// KICK username-only room activation. Uses an App Access Token; no member OAuth/login.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CLIENT_ID = Deno.env.get("KICK_CLIENT_ID")!;
const CLIENT_SECRET = Deno.env.get("KICK_CLIENT_SECRET")!;
const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: cors });

async function getAppToken(): Promise<string> {
  const response = await fetch("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.access_token) {
    console.error("KICK app token failed:", response.status);
    throw new Error("تعذر الاتصال بخدمة KICK. راجع Client ID وClient Secret.");
  }
  return String(payload.access_token);
}

async function kickApi(path: string, token: string, init: RequestInit = {}) {
  const response = await fetch("https://api.kick.com/public/v1" + path, {
    ...init,
    headers: {
      authorization: "Bearer " + token,
      "content-type": "application/json",
      ...(init.headers || {}),
    },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    console.error("KICK API error:", path, response.status, payload);
    const detail = payload?.message ?? payload?.error ?? payload?.errors ?? payload;
    throw new Error("KICK رفض الطلب (" + response.status + ") في " + path + ": " + (typeof detail === "string" ? detail : JSON.stringify(detail)));
  }
  return payload;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "استخدم POST." }, 405);
  if (!CLIENT_ID || !CLIENT_SECRET || !SERVICE_KEY) {
    return json({ error: "أضف KICK_CLIENT_ID وKICK_CLIENT_SECRET في Supabase Secrets." }, 503);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const username = String(body?.username ?? "").trim().replace(/^@/, "");
    if (!/^[A-Za-z0-9_]{2,30}$/.test(username)) {
      return json({ error: "يوزر KICK غير صالح." }, 400);
    }

    // Only allow channels listed in the site's managed NWA KICK directory.
    const { data: site, error: siteError } = await db
      .from("nwa_content").select("content").eq("id", 1).maybeSingle();
    if (siteError) throw siteError;
    const allowed = Array.isArray(site?.content?.kickChannels) ? site.content.kickChannels : [];
    if (!allowed.some((value: unknown) => String(value).trim().replace(/^@/, "").toLowerCase() === username.toLowerCase())) {
      return json({ error: "هذا اليوزر غير موجود ضمن قنوات أعضاء NWA المعتمدة." }, 403);
    }

    const token = await getAppToken();
    const channelPayload = await kickApi("/channels?slug=" + encodeURIComponent(username), token);
    const channel = channelPayload?.data?.[0];
    const broadcasterId = channel?.broadcaster_user_id ?? channel?.user_id ?? channel?.id;
    const canonicalUsername = channel?.slug ?? channel?.broadcaster_user?.username ?? channel?.username ?? username;
    if (!broadcasterId) return json({ error: "ما لقينا قناة بهذا اليوزر على KICK." }, 404);

    // Reuse an existing subscription when present; otherwise subscribe to chat.message.sent.
    const subscriptionsPayload = await kickApi("/events/subscriptions", token);
    const subscriptions = Array.isArray(subscriptionsPayload?.data)
      ? subscriptionsPayload.data
      : Array.isArray(subscriptionsPayload) ? subscriptionsPayload : [];
    const alreadySubscribed = subscriptions.some((sub: any) =>
      String(sub?.broadcaster_user_id) === String(broadcasterId) &&
      Array.isArray(sub?.events) &&
      sub.events.some((event: any) => event?.name === "chat.message.sent" && Number(event?.version) === 1)
    );
    if (!alreadySubscribed) {
      await kickApi("/events/subscriptions", token, {
        method: "POST",
        body: JSON.stringify({
          broadcaster_user_id: Number(broadcasterId),
          events: [{ name: "chat.message.sent", version: 1 }],
          method: "webhook",
        }),
      });
    }

    const { error: deactivateError } = await db
      .from("nwa_kick_channels").update({ active_for_room: false, updated_at: new Date().toISOString() })
      .eq("active_for_room", true);
    if (deactivateError) throw deactivateError;

    const { error: saveError } = await db.from("nwa_kick_channels").upsert({
      kick_user_id: String(broadcasterId),
      kick_username: String(canonicalUsername).slice(0, 80),
      active_for_room: true,
      last_subscribed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }, { onConflict: "kick_user_id" });
    if (saveError) throw saveError;

    return json({
      ok: true,
      username: String(canonicalUsername),
      broadcaster_user_id: String(broadcasterId),
      player_url: "https://player.kick.com/" + encodeURIComponent(String(canonicalUsername)),
      chat_webhook_ready: true,
    });
  } catch (error) {
    console.error("KICK room activation failed:", error);
    return json({ error: error instanceof Error ? error.message : "تعذر فتح غرفة KICK." }, 500);
  }
});
