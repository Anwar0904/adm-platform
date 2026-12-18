import { EmailProviderError, type EmailMessage } from "./lead-notification-core";

export async function sendResendEmail(message: EmailMessage, apiKey: string, idempotencyKey: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8_000),
    headers: { Authorization: `Bearer ${apiKey.trim()}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify(message),
  }).catch(() => { throw new EmailProviderError("network-failure", true); });
  if (!response.ok) throw new EmailProviderError(`provider-http-${response.status}`, response.status === 408 || response.status === 409 || response.status === 425 || response.status === 429 || response.status >= 500);
  const payload: unknown = await response.json().catch(() => ({}));
  const id = typeof payload === "object" && payload !== null && "id" in payload && typeof payload.id === "string" ? payload.id : undefined;
  return { id };
}
