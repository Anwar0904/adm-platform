export type EmailNotificationStatus =
  | "pending"
  | "sending"
  | "accepted"
  | "delivered"
  | "failed"
  | "suppressed";

const suppressionLabels: Record<string, string> = {
  NOTIFICATIONS_DISABLED: "notifications are disabled",
  MISSING_PROVIDER_CONFIGURATION: "provider configuration is incomplete",
  INVALID_SENDER: "sender address is invalid",
  INVALID_REPLY_TO: "reply-to address is invalid",
  INVALID_ADMIN_RECIPIENT: "administrator recipient is invalid",
  MISSING_PREVIEW_INBOX: "Preview test inbox is not configured",
  INVALID_PREVIEW_INBOX: "Preview test inbox is invalid",
  RECIPIENT_SUPPRESSED: "recipient is invalid or suppressed",
  // Existing persisted records retain the internal codes written by earlier releases.
  disabled: "notifications are disabled",
  "configuration-invalid": "provider configuration is incomplete",
  "preview-inbox-invalid": "Preview test inbox is missing or invalid",
  "recipient-invalid": "recipient is invalid or suppressed",
};

const deliveryFailureLabels: Record<string, string> = {
  "network-failure": "provider connection failed; retry state is recorded",
  "provider-failed": "provider request failed; retry state is recorded",
  "provider-http-408": "provider timed out; retry state is recorded",
  "provider-http-409": "provider reported a request conflict; retry state is recorded",
  "provider-http-425": "provider is temporarily unavailable; retry state is recorded",
  "provider-http-429": "provider rate limit reached; retry state is recorded",
  "provider-http-400": "provider rejected the email request; review sender configuration",
  "provider-http-401": "provider rejected authentication; review the server-side API key",
  "provider-http-403": "provider rejected the sender or account; review sender verification",
  "attempt-limit": "delivery retry limit reached; review provider configuration",
};

export function emailNotificationDiagnosticLabel(
  status: EmailNotificationStatus | undefined,
  reasonCode: string | undefined,
) {
  if (status === "suppressed") {
    return suppressionLabels[reasonCode ?? ""] ?? "delivery was suppressed; review notification configuration";
  }
  if (status === "failed" || status === "pending") {
    return deliveryFailureLabels[reasonCode ?? ""] ?? (status === "failed" ? "delivery failed; review provider configuration and retry state" : "");
  }
  return "";
}
