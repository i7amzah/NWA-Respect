// Supabase Edge Function: kick-webhook
// Required secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, KICK_BROADCASTER_USER_ID
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

function normalizeAnswer(value: string): string {
  return value.normalize("NFKC")
    .replace(/[\\u064B-\\u065F\\u0670\\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ىي]/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[.,،؛:!?؟"'()\\[\\]{}]/g, "")
    .replace(/\\s+/g, " ")
    .trim()
    .toLowerCase();
}

function editDistance(a: string, b: string): number {
  const left = Array.from(a), right = Array.from(b);
  const row = Array.from({ length: right.length + 1 }, (_, i) => i);
  for (let i = 1; i <= left.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= right.length; j++) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (left[i - 1] === right[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[right.length];
}

function findAnswerIndex(options: unknown[], answer: string): number {
  const normalized = normalizeAnswer(answer);
  const westernDigits = normalized
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)));
  if (/^[1-4]$/.test(westernDigits)) return Number(westernDigits) - 1;
  const normalizedOptions = options.map(option => normalizeAnswer(String(option)));
  const exact = normalizedOptions.findIndex(option => option === normalized);
  if (exact >= 0) return exact;
  const ranked = normalizedOptions.map((option, index) => ({
    index,
    distance: editDistance(normalized, option),
    length: Math.max(Array.from(normalized).length, Array.from(option).length),
  })).sort((a, b) => a.distance - b.distance);
  if (!ranked.length) return -1;
  const threshold = ranked[0].length >= 9 ? 2 : 1;
  if (ranked[0].distance > threshold) return -1;
  if (ranked[1] && ranked[1].distance === ranked[0].distance) return -1;
  return ranked[0].index;
}

function pemBytes(pem: string): Uint8Array {
  const body = pem.replace(/-----BEGIN PUBLIC KEY-----|-----END PUBLIC KEY-----|\s/g, "");
  const raw = atob(body);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function kickPublicKey(): Promise<CryptoKey> {
  const response = await fetch("https://api.kick.com/public/v1/public-key");
  if (!response.ok) throw new Error("Could not fetch KICK public key");
  const payload = await response.text();
  let pem = payload;
  try {
    const parsed = JSON.parse(payload);
    pem = parsed.public_key ?? parsed.data?.public_key ?? parsed.key ?? payload;
  } catch { /* endpoint may return PEM directly */ }
  return await crypto.subtle.importKey(
    "spki", pemBytes(pem), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"],
  );
}

async function verifyKick(raw: string, req: Request): Promise<boolean> {
  const id = req.headers.get("Kick-Event-Message-Id");
  const timestamp = req.headers.get("Kick-Event-Message-Timestamp");
  const signature = req.headers.get("Kick-Event-Signature");
  if (!id || !timestamp || !signature) return false;
  const sentAt = Date.parse(timestamp);
  if (!Number.isFinite(sentAt) || Math.abs(Date.now() - sentAt) > 5 * 60 * 1000) return false;
  const signed = new TextEncoder().encode(id + "." + timestamp + "." + raw);
  const sig = Uint8Array.from(atob(signature), (c) => c.charCodeAt(0));
  return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", await kickPublicKey(), sig, signed);
}

async function rest(path: string, init: RequestInit = {}) {
  const response = await fetch(SUPABASE_URL + "/rest/v1/" + path, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      authorization: "Bearer " + SERVICE_KEY,
      "content-type": "application/json",
      ...(init.headers || {}),
    },
  });
  const body = await response.text();
  if (!response.ok) throw new Error("Supabase request failed: " + body);
  return body ? JSON.parse(body) : null;
}

async function processMessage(event: any) {
  const broadcasterId = String(event?.broadcaster?.user_id ?? event?.broadcaster?.id ?? "");
  if (!broadcasterId) return;

  const { data: room, error: roomError } = await db
    .from("nwa_kick_channels")
    .select("kick_username")
    .eq("kick_user_id", broadcasterId)
    .eq("active_for_room", true)
    .maybeSingle();
  if (roomError) throw roomError;
  if (!room) return;

  const sender = event?.sender;
  const content = String(event?.content ?? "").trim();
  if (!content || content.length > 500) return;

  const messageId = String(event?.message_id ?? "");
  if (messageId) {
    const { error: chatError } = await db.from("nwa_kick_chat_messages").upsert({
      kick_message_id: messageId,
      kick_user_id: broadcasterId,
      channel_username: String(room.kick_username),
      sender_user_id: sender?.user_id ? String(sender.user_id) : null,
      sender_username: String(sender?.username || "مستخدم").slice(0, 80),
      sender_profile_picture: typeof sender?.profile_picture === "string" && sender.profile_picture.startsWith("https://")
        ? sender.profile_picture.slice(0, 1000)
        : null,
      content: content.slice(0, 500),
      sent_at: event?.created_at ? new Date(event.created_at).toISOString() : null,
    }, { onConflict: "kick_message_id", ignoreDuplicates: true });
    if (chatError) throw chatError;
  }

  // NWA game room: viewers join by typing دخول in the active KICK channel.
  const { data: gameRoom, error: gameRoomError } = await db
    .from("nwa_game_rooms")
    .select("id,code,game_type,status,current_question,questions")
    .eq("channel_username", String(room.kick_username))
    .in("status", ["lobby", "active"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (gameRoomError) throw gameRoomError;

  if (gameRoom && sender && !sender.is_anonymous && sender.user_id && sender.username) {
    const kickId = String(sender.user_id);
    const username = String(sender.username).slice(0, 24);
    const command = content.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
    // Only the plain Arabic commands are accepted; no exclamation or English aliases.
    const plainCommand = command.replace(/^إنعاش(?=\s|$)/, "انعاش");

    if (gameRoom.game_type === "draw") {
      let drawCommand = "";
      if (plainCommand === "دخول") drawCommand = "!دخول";
      else if (plainCommand === "خروج" || plainCommand === "leave") drawCommand = "!خروج";
      else if (plainCommand === "انسحاب") drawCommand = "!انسحاب";
      else if (/^طرد\s+[0-9]{1,3}$/.test(plainCommand)) drawCommand = "!" + plainCommand;
      else if (/^انعاش\s+[0-9]{1,3}$/.test(plainCommand)) drawCommand = "!" + plainCommand;

      if (drawCommand) {
        const { error: drawError } = await db.rpc("process_nwa_draw_command", {
          p_channel_username: String(room.kick_username),
          p_kick_user_id: kickId,
          p_nickname: username,
          p_command: drawCommand,
        });
        if (drawError) throw drawError;
      }
    } else if (plainCommand === "دخول") {
      // Chairs are locked once the host starts; late arrivals wait for the next room.
      const canJoin = gameRoom.status === "lobby" ||
        (gameRoom.status === "active" && gameRoom.game_type !== "chairs");
      if (canJoin) {
        const { error: joinError } = await db.from("nwa_game_players").upsert({
          room_id: gameRoom.id,
          nickname: username,
          kick_user_id: kickId,
          player_token: crypto.randomUUID(),
        }, { onConflict: "room_id,kick_user_id", ignoreDuplicates: true });
        if (joinError) throw joinError;
      }
    }

    // Chair rounds: viewers claim a free chair by typing its number in KICK chat.
    if (gameRoom.game_type === "chairs" && gameRoom.status === "active" && /^\d{1,2}$/.test(command)) {
      const { error: chairError } = await db.rpc("submit_nwa_chair_choice", {
        p_room_code: gameRoom.code,
        p_kick_user_id: kickId,
        p_nickname: username,
        p_chair_number: Number(command),
      });
      if (chairError) throw chairError;
    }

    // For quiz games, answers can also be sent directly in KICK chat.
    if (plainCommand !== "دخول" && gameRoom.status === "active" &&
        ["general", "flags", "animals", "football", "fastest"].includes(String(gameRoom.game_type))) {
      const question = gameRoom.questions?.[Number(gameRoom.current_question)];
      if (question && Array.isArray(question.options)) {
        const answerIndex = findAnswerIndex(question.options, content);
        if (answerIndex >= 0) {
          const { data: player } = await db.from("nwa_game_players")
            .select("id")
            .eq("room_id", gameRoom.id)
            .eq("kick_user_id", kickId)
            .maybeSingle();
          if (player) {
            const { error: answerError } = await db.rpc("submit_nwa_game_answer", {
              p_room_code: gameRoom.code,
              p_player_token: (await db.from("nwa_game_players").select("player_token")
                .eq("id", player.id).single()).data?.player_token,
              p_question_index: Number(gameRoom.current_question),
              p_answer_index: answerIndex,
            });
            if (answerError) throw answerError;
          }
        }
      }
    }
  }

  const { data: config, error: configError } = await db
    .from("nwa_event_config").select("active,current_question,questions,run_id").eq("id", 1).maybeSingle();
  if (configError || !config?.active) return;

  if (!sender || sender.is_anonymous || !sender.user_id || !sender.username) return;

  const kickId = String(sender.user_id);
  const username = String(sender.username).slice(0, 24);

  // Chat participation is automatic: viewers do not need to join on the website.
  let players = await rest(
    "nwa_event_players?select=id&kick_user_id=eq." + encodeURIComponent(kickId) + "&limit=1",
  );
  if (!players?.length) {
    await rest("nwa_event_players", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ nickname: username, kick_user_id: kickId, score: 0 }),
    }).catch(async (error) => {
      const check = await rest(
        "nwa_event_players?select=id&kick_user_id=eq." + encodeURIComponent(kickId) + "&limit=1",
      );
      if (!check?.length) throw error;
    });
    players = await rest(
      "nwa_event_players?select=id&kick_user_id=eq." + encodeURIComponent(kickId) + "&limit=1",
    );
  }
  if (!players?.length) return;
  const questionIndex = Number(config.current_question);
  const question = config.questions?.[questionIndex];
  if (!question || !Array.isArray(question.options)) return;

  const secret = await rest("nwa_event_secret?select=answer_keys&id=eq.1&limit=1");
  const correctIndex = Number(secret?.[0]?.answer_keys?.[questionIndex]);
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) return;
  const correctText = String(question.options[correctIndex] ?? "");
  if (!correctText || normalizeAnswer(content) !== normalizeAnswer(correctText)) return;

  const { error } = await db.rpc("submit_nwa_event_answer", {
    p_player_id: players[0].id,
    p_question_index: questionIndex,
    p_answer_index: correctIndex,
  });
  if (error) throw error;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const raw = await req.text();
  if (raw.length > 32_000) return json({ error: "Payload too large" }, 413);

  let event: any;
  try { event = JSON.parse(raw); } catch { return json({ error: "Invalid JSON" }, 400); }

  const eventType = req.headers.get("Kick-Event-Type") ?? "";
  // KICK's webhook endpoint verification challenge.
  if (eventType === "webhook_callback_verification" && typeof event.challenge === "string") {
    return new Response(event.challenge, { status: 200, headers: { "content-type": "text/plain" } });
  }

  try {
    if (!await verifyKick(raw, req)) return json({ error: "Invalid KICK signature" }, 401);
    if (eventType !== "chat.message.sent") return json({ ok: true, ignored: true });

    const messageId = req.headers.get("Kick-Event-Message-Id")!;
    const inserted = await rest("nwa_kick_webhook_receipts?on_conflict=message_id", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
      body: JSON.stringify({ message_id: messageId }),
    });
    if (!inserted?.length) return json({ ok: true, duplicate: true });

    try {
      await processMessage(event);
    } catch (processingError) {
      await rest("nwa_kick_webhook_receipts?message_id=eq." + encodeURIComponent(messageId), {
        method: "DELETE",
        headers: { Prefer: "return=minimal" },
      }).catch(() => null);
      throw processingError;
    }
    return json({ ok: true });
  } catch (error) {
    console.error("KICK webhook error:", error);
    return json({ error: "Webhook processing failed" }, 500);
  }
});