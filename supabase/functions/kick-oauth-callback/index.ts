// KICK OAuth 2.1 Authorization Code + PKCE start/callback handler.
// Required Supabase secrets:
// KICK_CLIENT_ID, KICK_CLIENT_SECRET, KICK_TOKEN_ENCRYPTION_KEY
// KICK_TOKEN_ENCRYPTION_KEY must be base64 for exactly 32 random bytes.
// Optional: KICK_REDIRECT_URI (must exactly match the KICK app setting).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CLIENT_ID = Deno.env.get("KICK_CLIENT_ID")!;
const CLIENT_SECRET = Deno.env.get("KICK_CLIENT_SECRET")!;
const REDIRECT_URI = Deno.env.get("KICK_REDIRECT_URI") ||
  `${SUPABASE_URL}/functions/v1/kick-oauth-callback`;
const ENCRYPTION_KEY = Deno.env.get("KICK_TOKEN_ENCRYPTION_KEY")!;
const db = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false },
});

const html = (title: string, message: string, status = 200) =>
  new Response(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="margin:0;background:#111;color:#eee;font:16px Arial;display:grid;min-height:100vh;place-items:center"><main style="max-width:520px;padding:32px;text-align:center"><h2>${title}</h2><p>${message}</p><p>يمكنك إغلاق هذه الصفحة والعودة إلى موقع NWA.</p></main></body></html>`, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });

function base64url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
async function encryptTokens(value: unknown): Promise<string> {
  const rawKey = fromBase64(ENCRYPTION_KEY);
  if (rawKey.length !== 32) throw new Error("KICK_TOKEN_ENCRYPTION_KEY must decode to 32 bytes");
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(JSON.stringify(value)),
  );
  return `v1.${base64url(iv)}.${base64url(new Uint8Array(ciphertext))}`;
}
function randomString(bytes = 32): string {
  return base64url(crypto.getRandomValues(new Uint8Array(bytes)));
}
function pageUrl(requestUrl: URL): string {
  return requestUrl.origin + requestUrl.pathname;
}

async function startOAuth(requestUrl: URL): Promise<Response> {
  if (!CLIENT_ID || !CLIENT_SECRET || !SERVICE_KEY || !ENCRYPTION_KEY) {
    return html("إعداد KICK غير مكتمل", "يلزم ضبط أسرار KICK في Supabase أولاً.", 503);
  }
  const state = randomString(32);
  const verifier = randomString(48);
  const challengeBytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = base64url(new Uint8Array(challengeBytes));
  const { error } = await db.from("nwa_kick_oauth_states").insert({
    state,
    code_verifier: verifier,
    expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
  });
  if (error) {
    console.error("Could not store KICK OAuth state:", error);
    return html("تعذر بدء الربط", "تعذر تجهيز جلسة الربط. حاول مرة ثانية لاحقاً.", 500);
  }

  const authorize = new URL("https://id.kick.com/oauth/authorize");
  authorize.search = new URLSearchParams({
    response_type: "code",
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: "user:read channel:read events:subscribe",
    code_challenge: challenge,
    code_challenge_method: "S256",
    state,
  }).toString();
  return Response.redirect(authorize.toString(), 302);
}

async function finishOAuth(url: URL): Promise<Response> {
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state || code.length > 4096 || state.length > 256) {
    return html("تعذر إكمال الربط", "رابط العودة من KICK غير مكتمل.", 400);
  }

  const { data: pending, error: stateError } = await db
    .from("nwa_kick_oauth_states")
    .select("state,code_verifier,expires_at")
    .eq("state", state)
    .maybeSingle();
  if (stateError || !pending || Date.parse(pending.expires_at) < Date.now()) {
    if (pending) await db.from("nwa_kick_oauth_states").delete().eq("state", state);
    return html("انتهت جلسة الربط", "ارجع للموقع وابدأ ربط KICK من جديد.", 400);
  }
  // One-time state: consume before exchanging the code.
  await db.from("nwa_kick_oauth_states").delete().eq("state", state);

  const tokenResponse = await fetch("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      redirect_uri: REDIRECT_URI,
      code_verifier: pending.code_verifier,
    }),
  });
  const tokens = await tokenResponse.json().catch(() => null);
  if (!tokenResponse.ok || !tokens?.access_token || !tokens?.refresh_token) {
    console.error("KICK token exchange failed:", tokenResponse.status);
    return html("فشل ربط KICK", "KICK لم يقبل عملية التفويض. تأكد من إعداد Redirect URL وحاول مجدداً.", 502);
  }

  const userResponse = await fetch("https://api.kick.com/public/v1/users", {
    headers: { authorization: `Bearer ${tokens.access_token}` },
  });
  const userPayload = await userResponse.json().catch(() => null);
  const user = userPayload?.data?.[0];
  const kickUserId = user?.user_id ?? user?.id;
  const username = user?.name ?? user?.username;
  if (!userResponse.ok || !kickUserId || !username) {
    console.error("Could not identify authorized KICK user:", userResponse.status);
    return html("تعذر تحديد الحساب", "تم التفويض لكن تعذر قراءة بيانات حساب KICK. تواصل مع مسؤول الموقع.", 502);
  }

  const encrypted = await encryptTokens(tokens);
  const expiresAt = Number.isFinite(Number(tokens.expires_in))
    ? new Date(Date.now() + Number(tokens.expires_in) * 1000).toISOString()
    : null;
  const { error: saveError } = await db.from("nwa_kick_connections").upsert({
    kick_user_id: String(kickUserId),
    kick_username: String(username).slice(0, 80),
    encrypted_tokens: encrypted,
    scopes: String(tokens.scope ?? "").split(" ").filter(Boolean),
    token_expires_at: expiresAt,
    updated_at: new Date().toISOString(),
  }, { onConflict: "kick_user_id" });

  if (saveError) {
    console.error("Could not save KICK connection:", saveError);
    return html("تعذر حفظ الربط", "لم نتمكن من حفظ الاتصال بأمان. حاول مرة ثانية.", 500);
  }
  return html("تم ربط KICK بنجاح", `تم ربط قناة ${String(username).replace(/[<>&"]/g, "")} بموقع NWA.`);
}

Deno.serve(async (req: Request) => {
  if (req.method !== "GET") return html("طريقة طلب غير مدعومة", "استخدم رابط بدء الربط من الموقع.", 405);
  const url = new URL(req.url);
  if (url.searchParams.has("error")) {
    return html("تم إلغاء ربط KICK", "لم يتم منح الإذن. يمكنك المحاولة مرة ثانية من الموقع.", 400);
  }
  try {
    if (url.searchParams.has("code")) return await finishOAuth(url);
    return await startOAuth(url);
  } catch (error) {
    console.error("KICK OAuth callback error:", error);
    return html("حدث خطأ", "تعذر إكمال ربط KICK حالياً. حاول لاحقاً.", 500);
  }
});
