import express from "express";
import http from "node:http";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import helmet from "helmet";
import { Server } from "socket.io";

const app = express();
app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.get("/health", (_req, res) => res.json({ ok: true, service: "nwa-climb", version: 1 }));

const server = http.createServer(app);
const allowedOrigins = (process.env.CLIENT_ORIGINS || "https://i7amzah.github.io")
  .split(",").map((x) => x.trim()).filter(Boolean);
const io = new Server(server, {
  cors: { origin: allowedOrigins, methods: ["GET", "POST"] },
  transports: ["websocket", "polling"],
  pingInterval: 25000,
  pingTimeout: 20000,
  maxHttpBufferSize: 16_000
});

const PORT = Number(process.env.PORT || 3000);
const BCRYPT_ROUNDS = Math.min(14, Math.max(10, Number(process.env.BCRYPT_ROUNDS || 12)));
const MAX_ROOMS = Math.max(10, Number(process.env.MAX_ROOMS || 300));
const DEFAULT_ROOM_LIMIT = Math.max(2, Math.min(24, Number(process.env.MAX_PLAYERS_PER_ROOM || 12)));
const rooms = new Map();
const socketRoom = new Map();
const failedJoins = new Map();
const CHAT_FILTER = [/\b(spamword1|spamword2)\b/gi];

const cleanText = (value, max) => String(value ?? "").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, max);
const normalizeRoomName = (value) => cleanText(value, 28).replace(/\s+/g, " ");
const normalizePassword = (value) => typeof value === "string" ? value : "";
const safePlayer = (p, room) => ({ id: p.id, name: room?.streamerMode || p.streamerHidden ? "لاعب مخفي" : p.name, streamerHidden: p.streamerHidden });
const emitRoom = (room, event, payload) => io.to(room.id).emit(event, payload);
const publicRoomInfo = (room) => ({
  name: room.name,
  players: room.players.size,
  capacity: room.capacity
});

function getRoomBySocket(socket) {
  const id = socketRoom.get(socket.id);
  return id ? rooms.get(id) : null;
}
function removePlayer(socket, reason = "left") {
  const room = getRoomBySocket(socket);
  if (!room) return;
  const player = room.players.get(socket.id);
  room.players.delete(socket.id);
  socketRoom.delete(socket.id);
  socket.leave(room.id);
  emitRoom(room, "player-left", { id: socket.id, reason });
  if (room.players.size === 0) {
    rooms.delete(room.id);
    return;
  }
  if (room.hostId === socket.id) {
    const next = room.players.values().next().value;
    room.hostId = next.id;
    emitRoom(room, "host-changed", { hostId: room.hostId });
  }
  emitRoom(room, "room-state", {
    players: [...room.players.values()].map((p) => safePlayer(p, room)),
    hostId: room.hostId
  });
  if (player) emitRoom(room, "room-count", { players: room.players.size });
}
function joinFailureKey(socket, roomName) {
  return `${socket.handshake.address || "unknown"}:${roomName.toLowerCase()}`;
}
function isJoinBlocked(socket, roomName) {
  const key = joinFailureKey(socket, roomName);
  const entry = failedJoins.get(key);
  if (!entry) return false;
  if (Date.now() - entry.startedAt > 10 * 60_000) {
    failedJoins.delete(key);
    return false;
  }
  return entry.count >= 5;
}
function recordFailedJoin(socket, roomName) {
  const key = joinFailureKey(socket, roomName);
  const entry = failedJoins.get(key);
  if (!entry || Date.now() - entry.startedAt > 10 * 60_000) {
    failedJoins.set(key, { startedAt: Date.now(), count: 1 });
  } else {
    entry.count++;
  }
}
function resetFailedJoin(socket, roomName) {
  failedJoins.delete(joinFailureKey(socket, roomName));
}
function filterChat(text) {
  let result = cleanText(text, 240);
  for (const pattern of CHAT_FILTER) result = result.replace(pattern, "••••");
  return result;
}
function sendRoomError(socket, code, message) {
  socket.emit("room-error", { code, message });
}

io.on("connection", (socket) => {
  socket.emit("server-ready", { version: 1 });

  socket.on("list-public-rooms", () => {
    socket.emit("public-rooms", [...rooms.values()]
      .filter((room) => room.visibility === "public" && !room.closed)
      .map(publicRoomInfo));
  });

  socket.on("create-room", async (input = {}) => {
    try {
      if (getRoomBySocket(socket)) return sendRoomError(socket, "ALREADY_IN_ROOM", "اخرج من غرفتك الحالية أولاً.");
      const name = normalizeRoomName(input.name);
      const password = normalizePassword(input.password);
      const visibility = input.visibility === "public" ? "public" : "private";
      const playerName = cleanText(input.playerName || "لاعب NWA", 18);
      const capacity = Math.max(2, Math.min(DEFAULT_ROOM_LIMIT, Number(input.capacity || DEFAULT_ROOM_LIMIT)));
      if (name.length < 3) return sendRoomError(socket, "INVALID_NAME", "اسم الغرفة يجب أن يكون 3 أحرف على الأقل.");
      if (password.length < 8 || password.length > 72) return sendRoomError(socket, "INVALID_PASSWORD", "كلمة المرور يجب أن تكون من 8 إلى 72 حرفاً.");
      if (rooms.size >= MAX_ROOMS) return sendRoomError(socket, "SERVER_FULL", "وصل السيرفر إلى الحد الأقصى للغرف.");
      if ([...rooms.values()].some((r) => r.name.toLowerCase() === name.toLowerCase())) {
        return sendRoomError(socket, "NAME_TAKEN", "اسم الغرفة مستخدم. اختر اسماً آخر.");
      }
      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const id = crypto.randomUUID();
      const room = {
        id, name, passwordHash, visibility, capacity, hostId: socket.id,
        players: new Map(), bans: new Set(), createdAt: Date.now(), closed: false,
        streamerMode: Boolean(input.streamerMode), preventPush: input.preventPush !== false,
        checkpointByPlayer: new Map()
      };
      room.players.set(socket.id, {
        id: socket.id, name: playerName, streamerHidden: Boolean(input.hideOwnName),
        x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, checkpoint: 0, lastInputAt: Date.now()
      });
      rooms.set(id, room);
      socketRoom.set(socket.id, id);
      socket.join(id);
      socket.emit("room-joined", {
        room: { name: room.name, visibility: room.visibility, capacity: room.capacity },
        isHost: true,
        players: [safePlayer(room.players.get(socket.id))]
      });
      if (visibility === "public") io.emit("public-room-added", publicRoomInfo(room));
    } catch (error) {
      console.error("create-room failed", error);
      sendRoomError(socket, "SERVER_ERROR", "تعذر إنشاء الغرفة حالياً.");
    }
  });

  socket.on("join-room", async (input = {}) => {
    try {
      if (getRoomBySocket(socket)) return sendRoomError(socket, "ALREADY_IN_ROOM", "اخرج من غرفتك الحالية أولاً.");
      const name = normalizeRoomName(input.name);
      const password = normalizePassword(input.password);
      const room = [...rooms.values()].find((r) => r.name.toLowerCase() === name.toLowerCase() && !r.closed);
      if (!room) return sendRoomError(socket, "NOT_FOUND", "الغرفة غير موجودة.");
      if (isJoinBlocked(socket, room.name)) return sendRoomError(socket, "TOO_MANY_ATTEMPTS", "محاولات كثيرة. انتظر 10 دقائق ثم حاول مجدداً.");
      if (room.bans.has(socket.handshake.address || "unknown")) return sendRoomError(socket, "BANNED", "لا يمكنك الدخول إلى هذه الغرفة.");
      const valid = await bcrypt.compare(password, room.passwordHash);
      if (!valid) {
        recordFailedJoin(socket, room.name);
        return sendRoomError(socket, "BAD_PASSWORD", "كلمة المرور غير صحيحة.");
      }
      resetFailedJoin(socket, room.name);
      if (room.players.size >= room.capacity) return sendRoomError(socket, "FULL", "الغرفة ممتلئة.");
      const playerName = cleanText(input.playerName || "لاعب NWA", 18);
      const player = {
        id: socket.id, name: playerName, streamerHidden: Boolean(input.hideOwnName),
        x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, checkpoint: 0, lastInputAt: Date.now()
      };
      room.players.set(socket.id, player);
      socketRoom.set(socket.id, room.id);
      socket.join(room.id);
      socket.emit("room-joined", {
        room: { name: room.name, visibility: room.visibility, capacity: room.capacity },
        isHost: false,
        players: [...room.players.values()].map((p) => safePlayer(p, room))
      });
      socket.to(room.id).emit("player-joined", safePlayer(player, room));
      emitRoom(room, "room-count", { players: room.players.size });
      emitRoom(room, "room-state", {
        players: [...room.players.values()].map((p) => safePlayer(p, room)),
        hostId: room.hostId
      });
    } catch (error) {
      console.error("join-room failed", error);
      sendRoomError(socket, "SERVER_ERROR", "تعذر الانضمام للغرفة حالياً.");
    }
  });

  socket.on("player-input", (input = {}) => {
    const room = getRoomBySocket(socket);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player) return;
    const now = Date.now();
    if (now - player.lastInputAt < 25) return;
    player.lastInputAt = now;
    // Server validates and clamps movement input. Full collision/physics authority
    // must be connected to the final shared map before enabling ranked play.
    const x = Number(input.x), z = Number(input.z);
    player.vx = Number.isFinite(x) ? Math.max(-1, Math.min(1, x)) : 0;
    player.vz = Number.isFinite(z) ? Math.max(-1, Math.min(1, z)) : 0;
    player.vy = input.jump === true ? Math.min(9.3, Math.max(0, Number(player.vy) || 0)) : 0;
    player.x = Number.isFinite(Number(input.xPos)) ? Math.max(-100, Math.min(100, Number(input.xPos))) : player.x;
    player.y = Number.isFinite(Number(input.yPos)) ? Math.max(0, Math.min(300, Number(input.yPos))) : player.y;
    player.z = Number.isFinite(Number(input.zPos)) ? Math.max(-100, Math.min(100, Number(input.zPos))) : player.z;
    socket.to(room.id).volatile.emit("player-state", {
      id: socket.id, name: player.name, x: player.x, y: player.y, z: player.z,
      rotation: Number.isFinite(Number(input.rotation)) ? Number(input.rotation) : 0,
      vx: player.vx, vy: player.vy, vz: player.vz, at: now
    });
  });

  socket.on("start-race", (input = {}) => {
    const room = getRoomBySocket(socket);
    if (!room || room.hostId !== socket.id) return sendRoomError(socket, "NOT_HOST", "هذا الخيار متاح لمنشئ الغرفة فقط.");
    const startedAt = Math.max(Date.now() + 1000, Math.min(Date.now() + 15000, Number(input.startedAt) || Date.now() + 4000));
    emitRoom(room, "race-start", { startedAt });
  });

  socket.on("player-finish", (input = {}) => {
    const room = getRoomBySocket(socket);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player) return;
    emitRoom(room, "player-finish", {
      id: socket.id,
      name: player.name,
      time: Math.max(Date.now() - 24 * 60 * 60_000, Math.min(Date.now(), Number(input.time) || Date.now()))
    });
  });

  socket.on("checkpoint", (input = {}) => {
    const room = getRoomBySocket(socket);
    if (!room) return;
    const index = Math.max(0, Math.min(100, Number(input.index) || 0));
    const player = room.players.get(socket.id);
    if (!player || index < player.checkpoint) return;
    // Until map-specific checkpoint coordinates are registered, only accept
    // monotonically increasing checkpoint indexes, not client-supplied positions.
    player.checkpoint = index;
    room.checkpointByPlayer.set(socket.id, index);
    socket.to(room.id).emit("player-checkpoint", { id: socket.id, index });
  });

  socket.on("chat-message", (input = {}) => {
    const room = getRoomBySocket(socket);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player) return;
    const now = Date.now();
    if (now - (player.lastChatAt || 0) < 900) return;
    player.lastChatAt = now;
    const text = filterChat(input.text);
    if (!text) return;
    emitRoom(room, "chat-message", {
      id: socket.id,
      name: room.streamerMode || player.streamerHidden ? "لاعب مخفي" : player.name,
      text, at: Date.now()
    });
  });

  socket.on("host-settings", (input = {}) => {
    const room = getRoomBySocket(socket);
    if (!room || room.hostId !== socket.id) return sendRoomError(socket, "NOT_HOST", "هذا الخيار متاح لمنشئ الغرفة فقط.");
    if (typeof input.streamerMode === "boolean") room.streamerMode = input.streamerMode;
    if (typeof input.preventPush === "boolean") room.preventPush = input.preventPush;
    emitRoom(room, "room-settings", { streamerMode: room.streamerMode, preventPush: room.preventPush });
    emitRoom(room, "room-state", { players: [...room.players.values()].map((p) => safePlayer(p, room)), hostId: room.hostId });
  });

  socket.on("kick-player", (input = {}) => {
    const room = getRoomBySocket(socket);
    if (!room || room.hostId !== socket.id) return sendRoomError(socket, "NOT_HOST", "هذا الخيار متاح لمنشئ الغرفة فقط.");
    const target = String(input.playerId || "");
    if (!room.players.has(target) || target === socket.id) return;
    const targetSocket = io.sockets.sockets.get(target);
    targetSocket?.emit("room-kicked", { message: "أخرجك منشئ الغرفة." });
    if (targetSocket) removePlayer(targetSocket, "kicked");
  });

  socket.on("ban-player", (input = {}) => {
    const room = getRoomBySocket(socket);
    if (!room || room.hostId !== socket.id) return sendRoomError(socket, "NOT_HOST", "هذا الخيار متاح لمنشئ الغرفة فقط.");
    const target = String(input.playerId || "");
    const targetSocket = io.sockets.sockets.get(target);
    if (!targetSocket || target === socket.id || !room.players.has(target)) return;
    room.bans.add(targetSocket.handshake.address || "unknown");
    targetSocket.emit("room-kicked", { message: "تم حظرك من هذه الغرفة." });
    removePlayer(targetSocket, "banned");
  });

  socket.on("change-room-password", async (input = {}) => {
    const room = getRoomBySocket(socket);
    if (!room || room.hostId !== socket.id) return sendRoomError(socket, "NOT_HOST", "هذا الخيار متاح لمنشئ الغرفة فقط.");
    const password = normalizePassword(input.password);
    if (password.length < 8 || password.length > 72) return sendRoomError(socket, "INVALID_PASSWORD", "كلمة المرور يجب أن تكون من 8 إلى 72 حرفاً.");
    room.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    socket.emit("host-action-ok", { action: "password-changed" });
  });

  socket.on("close-room", () => {
    const room = getRoomBySocket(socket);
    if (!room || room.hostId !== socket.id) return sendRoomError(socket, "NOT_HOST", "هذا الخيار متاح لمنشئ الغرفة فقط.");
    room.closed = true;
    emitRoom(room, "room-closed", { message: "أغلق منشئ الغرفة هذه الغرفة." });
    for (const id of [...room.players.keys()]) {
      const target = io.sockets.sockets.get(id);
      if (target) {
        socketRoom.delete(id);
        target.leave(room.id);
      }
    }
    if (room.visibility === "public") io.emit("public-room-removed", { name: room.name });
    rooms.delete(room.id);
  });

  socket.on("leave-room", () => removePlayer(socket));
  socket.on("disconnect", () => removePlayer(socket, "disconnected"));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`NWA CLIMB multiplayer server listening on ${PORT}`);
});
