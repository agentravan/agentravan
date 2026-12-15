import "server-only";
import { ConfigError, config } from "./env";

/**
 * OTP delivery providers. Pick one with OTP_PROVIDER; keys come only from env.
 *   msg91     MSG91_AUTH_KEY, MSG91_TEMPLATE_ID           (DLT-approved template, India)
 *   twilio    TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM
 *   whatsapp  WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE_NAME  (Meta Cloud API, Authentication template)
 *   console   prints to the SERVER terminal; refused on Vercel and in production unless ALLOW_CONSOLE_OTP=true off Vercel
 *
 * Providers receive the code only to deliver it. Nothing here logs the code
 * (except the console provider, by design, in the server terminal).
 */
export interface OtpProvider {
  name: string;
  send(mobile10: string, code: string, purpose: string): Promise<void>;
}

export class OtpDeliveryError extends Error {}

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new ConfigError(`${name} is not set`);
  return v;
}

async function post(url: string, init: RequestInit, what: string) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal, cache: "no-store" });
    if (!res.ok) throw new OtpDeliveryError(`${what} responded ${res.status}`);
  } catch (e) {
    if (e instanceof OtpDeliveryError) throw e;
    throw new OtpDeliveryError(`${what} unreachable`);
  } finally {
    clearTimeout(t);
  }
}

const msg91: OtpProvider = {
  name: "msg91",
  async send(mobile, code) {
    const body = { template_id: need("MSG91_TEMPLATE_ID"), recipients: [{ mobiles: `91${mobile}`, otp: code }] };
    await post(
      "https://control.msg91.com/api/v5/flow/",
      { method: "POST", headers: { authkey: need("MSG91_AUTH_KEY"), "Content-Type": "application/json" }, body: JSON.stringify(body) },
      "MSG91",
    );
  },
};

const twilio: OtpProvider = {
  name: "twilio",
  async send(mobile, code) {
    const sid = need("TWILIO_ACCOUNT_SID");
    const auth = Buffer.from(`${sid}:${need("TWILIO_AUTH_TOKEN")}`).toString("base64");
    const form = new URLSearchParams({
      To: `+91${mobile}`,
      From: need("TWILIO_FROM"),
      Body: `${code} is your VidyaFlow verification code. It expires in 5 minutes. Do not share it with anyone.`,
    });
    await post(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
      { method: "POST", headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" }, body: form },
      "Twilio",
    );
  },
};

const whatsapp: OtpProvider = {
  name: "whatsapp",
  async send(mobile, code) {
    const body = {
      messaging_product: "whatsapp",
      to: `91${mobile}`,
      type: "template",
      template: {
        name: need("WHATSAPP_TEMPLATE_NAME"),
        language: { code: process.env.WHATSAPP_TEMPLATE_LANG ?? "en" },
        components: [
          { type: "body", parameters: [{ type: "text", text: code }] },
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
        ],
      },
    };
    await post(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(need("WHATSAPP_PHONE_NUMBER_ID"))}/messages`,
      { method: "POST", headers: { Authorization: `Bearer ${need("WHATSAPP_TOKEN")}`, "Content-Type": "application/json" }, body: JSON.stringify(body) },
      "WhatsApp",
    );
  },
};

const consoleProvider: OtpProvider = {
  name: "console",
  async send(mobile, code, purpose) {
    // Server terminal only. Never reaches the browser or the API response.
    process.stdout.write(`[vidyaflow:dev-otp] purpose=${purpose} to=XXXXXX${mobile.slice(6)} code=${code}\n`);
  },
};

export function getOtpProvider(): OtpProvider {
  switch (config.otpProvider) {
    case "msg91":
      return msg91;
    case "twilio":
      return twilio;
    case "whatsapp":
      return whatsapp;
    case "console":
      if (!config.consoleOtpAllowed) throw new ConfigError("Console OTP provider is not allowed in this environment");
      return consoleProvider;
    default:
      throw new ConfigError("OTP_PROVIDER is not configured");
  }
}

/** In DEMO_MODE every OTP goes to OTP_REDIRECT_TO, so synthetic records never text a real family. */
export function deliveryTarget(mobile: string): string {
  if (config.demoMode) {
    if (!/^[6-9]\d{9}$/.test(config.otpRedirectTo)) throw new ConfigError("DEMO_MODE needs OTP_REDIRECT_TO");
    return config.otpRedirectTo;
  }
  return mobile;
}
