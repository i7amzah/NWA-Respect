const { Client, GatewayIntentBits } = require("discord.js");

const required = ["DISCORD_BOT_TOKEN", "DISCORD_CHANNEL_ID", "GITHUB_TOKEN", "GITHUB_REPO"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const CHANNEL_ID = process.env.DISCORD_CHANNEL_ID;
const REPO = process.env.GITHUB_REPO;
const BRANCH = process.env.GITHUB_BRANCH || "main";
const FEED_PATH = process.env.CLIPS_FEED_PATH || "clips.json";
const API = "https://api.github.com";
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

let writeQueue = Promise.resolve();

function queueFeedChange(change) {
  writeQueue = writeQueue.then(change).catch(error => {
    console.error("Feed update failed:", error.message || error);
  });
  return writeQueue;
}

async function githubRequest(path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "NWA-Clips-Bot",
      ...(options.headers || {})
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.message || `GitHub API error ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return body;
}

async function readFeed() {
  const path = `/repos/${REPO}/contents/${encodeURIComponent(FEED_PATH).replace(/%2F/g, "/")}?ref=${encodeURIComponent(BRANCH)}`;
  try {
    const file = await githubRequest(path);
    const decoded = Buffer.from(file.content.replace(/\n/g, ""), "base64").toString("utf8");
    const data = JSON.parse(decoded);
    return { clips: Array.isArray(data) ? data : [], sha: file.sha };
  } catch (error) {
    if (error.status === 404) return { clips: [], sha: null };
    throw error;
  }
}

async function saveFeed(clips, sha) {
  const path = `/repos/${REPO}/contents/${encodeURIComponent(FEED_PATH).replace(/%2F/g, "/")}`;
  const body = {
    message: "Update NWA clips feed",
    content: Buffer.from(JSON.stringify(clips, null, 2) + "\n", "utf8").toString("base64"),
    branch: BRANCH
  };
  if (sha) body.sha = sha;
  return githubRequest(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

function extractUrls(content) {
  const matches = String(content || "").match(/https?:\/\/[^\s<>]+/gi) || [];
  return [...new Set(matches.map(value => value.replace(/[),.!?\]}]+$/g, "")))];
}

function makeClip(message, url, index) {
  const memberName = message.member?.displayName;
  const displayName = memberName || message.author.globalName || message.author.username;
  return {
    messageId: message.id,
    clipId: `${message.id}-${index}`,
    username: message.author.username,
    displayName,
    avatar: message.author.displayAvatarURL({ extension: "png", size: 128 }),
    url,
    createdAt: message.createdAt.toISOString()
  };
}

function clipsFromMessage(message) {
  if (!message || message.author?.bot || message.channelId !== CHANNEL_ID) return [];
  const urls = extractUrls(message.content);
  for (const attachment of message.attachments.values()) {
    if (attachment.contentType?.startsWith("video/") || /\.(mp4|webm|ogg)(\?|#|$)/i.test(attachment.url)) {
      urls.push(attachment.url);
    }
  }
  return [...new Set(urls)].map((url, index) => makeClip(message, url, index));
}

async function upsertMessage(message) {
  const incoming = clipsFromMessage(message);
  if (!incoming.length) return;
  const { clips, sha } = await readFeed();
  const withoutThisMessage = clips.filter(clip => clip.messageId !== message.id);
  const next = [...incoming, ...withoutThisMessage]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  await saveFeed(next, sha);
  console.log(`Published ${incoming.length} clip link(s) from @${message.author.username}`);
}

async function removeMessage(messageId) {
  const { clips, sha } = await readFeed();
  const next = clips.filter(clip => clip.messageId !== messageId);
  if (next.length !== clips.length) {
    await saveFeed(next, sha);
    console.log(`Removed deleted Discord message ${messageId} from feed`);
  }
}

async function importRecentMessages(channel) {
  console.log("Importing recent messages from the configured clips channel...");
  const messages = await channel.messages.fetch({ limit: 100 });
  const all = [];
  for (const message of messages.values()) all.push(...clipsFromMessage(message));
  if (!all.length) {
    console.log("No clip links found in the latest 100 channel messages.");
    return;
  }
  const { clips, sha } = await readFeed();
  const importedIds = new Set(all.map(clip => clip.clipId));
  const merged = [...all, ...clips.filter(clip => !importedIds.has(clip.clipId))]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  await saveFeed(merged, sha);
  console.log(`Imported/checked ${all.length} clip link(s).`);
}

client.once("ready", async () => {
  console.log(`NWA Clips Bot is online as ${client.user.tag}`);
  const channel = await client.channels.fetch(CHANNEL_ID).catch(() => null);
  if (!channel || !channel.isTextBased() || !channel.messages) {
    console.error("Cannot access the configured clips channel. Check its ID and the bot's View Channel / Read Message History permissions.");
    return;
  }
  await queueFeedChange(() => importRecentMessages(channel));
});

client.on("messageCreate", message => {
  if (message.channelId === CHANNEL_ID) {
    queueFeedChange(() => upsertMessage(message));
  }
});

client.on("messageDelete", message => {
  if (message.channelId === CHANNEL_ID && message.id) {
    queueFeedChange(() => removeMessage(message.id));
  }
});

client.on("error", error => console.error("Discord client error:", error));
process.on("unhandledRejection", error => console.error("Unhandled rejection:", error));

client.login(process.env.DISCORD_BOT_TOKEN);
