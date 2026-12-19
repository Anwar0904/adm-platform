import { createHash } from "node:crypto";
import { CANONICAL_SITE_URL } from "@/config/site";
import type { ILead, LeadEmailNotificationState } from "@/types/lead.types";

const MAX_ATTEMPTS = 3;
const RETRY_DELAYS_MS = [60_000, 5 * 60_000];
const ADDRESS = /^[^\s@<>(),;:\\"\[\]]+@[^\s@<>(),;:\\"\[\]]+\.[^\s@<>(),;:\\"\[\]]+$/;

export type NotificationKind = "admin" | "customer";
export type NotificationSuppressionReason =
  | "NOTIFICATIONS_DISABLED"
  | "MISSING_PROVIDER_CONFIGURATION"
  | "INVALID_SENDER"
  | "INVALID_REPLY_TO"
  | "INVALID_ADMIN_RECIPIENT"
  | "MISSING_PREVIEW_INBOX"
  | "INVALID_PREVIEW_INBOX"
  | "RECIPIENT_SUPPRESSED";
export type LeadLike = Pick<ILead, "fullName" | "email" | "phone" | "company" | "website" | "projectTitle" | "projectType" | "timeline" | "preferredContact" | "serviceInterestLabels" | "budgetLabel" | "message" | "inquiryType" | "createdAt" | "emailNotifications"> & { _id: string | { toString(): string } };
export type Environment = Readonly<Record<string, string | undefined>>;
export type EmailMessage = { from: string; to: string[]; reply_to?: string; subject: string; text: string; html: string };

export function validEmailAddress(value: string | undefined): value is string {
  return Boolean(value && value === value.trim() && !/[\r\n\0]/.test(value) && value.length <= 254 && ADDRESS.test(value));
}

function validSender(value: string | undefined): value is string {
  if (!value || value !== value.trim() || /[\r\n\0]/.test(value) || value.length > 254) return false;
  const match = /^(?:[^<>\r\n]{1,100}\s<([^<>\s]+)>|([^<>\s]+))$/.exec(value);
  return Boolean(match && validEmailAddress(match[1] ?? match[2]));
}

export function escapeEmailHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}

export function renderLeadEmail(kind: NotificationKind, lead: LeadLike, env: Environment) {
  const escapeHtml = escapeEmailHtml;
  const reference = String(lead._id);
  const created = new Date(lead.createdAt).toISOString();
  const dashboardUrl = new URL(`/admin/consultations?leadId=${encodeURIComponent(reference)}`, CANONICAL_SITE_URL).toString();
  const websiteUrl = CANONICAL_SITE_URL;
  if (kind === "customer") {
    const name = lead.fullName;
    const service = lead.serviceInterestLabels?.filter(Boolean).join(", ");
    const subject = "We received your inquiry | Arazi Digital Media";
    const text = [
      `Hello ${name}`, "", "Thank you for contacting Arazi Digital Media. Your inquiry has been received by our team.",
      `Reference: ${reference}`, service ? `Service of interest: ${service}` : "",
      "Our team will review the information and follow up using the contact details you provided. A consultation request is not a confirmed appointment.",
      "", `Visit our website: ${websiteUrl}`, "Arazi Digital Media",
    ].filter(Boolean).join("\n");
    const html = `<div style="margin:0;background:#f4f7fb;padding:24px;font-family:Arial,sans-serif;color:#172033"><table role="presentation" style="max-width:600px;width:100%;margin:auto;background:#fff;border-radius:12px"><tr><td style="padding:32px"><p style="margin:0 0 20px;color:#1d4ed8;font-size:13px;font-weight:bold;letter-spacing:.08em">ARAZI DIGITAL MEDIA</p><h1 style="font-size:24px;margin:0 0 18px">We received your inquiry</h1><p>Hello ${escapeHtml(name)},</p><p>Thank you for contacting Arazi Digital Media. Your inquiry has been received by our team.</p><p><strong>Reference:</strong> ${escapeHtml(reference)}</p>${service ? `<p><strong>Service of interest:</strong> ${escapeHtml(service)}</p>` : ""}<p>Our team will review the information and follow up using the contact details you provided. A consultation request is not a confirmed appointment.</p><p><a style="display:inline-block;background:#1d4ed8;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none" href="${escapeHtml(websiteUrl)}">Visit our website</a></p><p style="color:#64748b;font-size:12px">Arazi Digital Media</p></td></tr></table></div>`;
    return { to: lead.email, subject, text, html };
  }
  const fields = [
    ["Name", lead.fullName], ["Email", lead.email], ["Phone", lead.phone], ["Company", lead.company],
    ["Website", lead.website], ["Inquiry type", lead.inquiryType], ["Project", lead.projectTitle],
    ["Project type", lead.projectType], ["Service interest", lead.serviceInterestLabels?.join(", ")],
    ["Budget", lead.budgetLabel], ["Timeline", lead.timeline], ["Preferred contact", lead.preferredContact],
    ["Submitted", created], ["Reference", reference],
  ].filter((entry): entry is [string, string] => typeof entry[1] === "string" && Boolean(entry[1]));
  const subject = `New ${lead.inquiryType} inquiry | ADM ${reference}`;
  const text = ["A new public inquiry was saved.", ...fields.map(([label, value]) => `${label}: ${value}`), "", "Message:", lead.message, "", `Open protected admin dashboard: ${dashboardUrl}`].join("\n");
  const htmlRows = fields.map(([label, value]) => `<tr><th align="left" style="padding:8px;border-bottom:1px solid #e5e7eb">${escapeHtml(label)}</th><td style="padding:8px;border-bottom:1px solid #e5e7eb">${escapeHtml(value)}</td></tr>`).join("");
  const html = `<div style="margin:0;background:#f4f7fb;padding:24px;font-family:Arial,sans-serif;color:#172033"><table role="presentation" style="max-width:680px;width:100%;margin:auto;background:#fff;border-radius:12px"><tr><td style="padding:28px"><p style="margin:0 0 18px;color:#1d4ed8;font-size:13px;font-weight:bold;letter-spacing:.08em">ARAZI DIGITAL MEDIA · LEAD NOTIFICATION</p><h1 style="font-size:22px">New ${escapeHtml(lead.inquiryType)} inquiry</h1><table style="width:100%;border-collapse:collapse">${htmlRows}</table><h2 style="font-size:16px;margin:24px 0 8px">Message</h2><p style="white-space:pre-wrap;overflow-wrap:anywhere">${escapeHtml(lead.message)}</p><p><a style="display:inline-block;background:#1d4ed8;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none" href="${escapeHtml(dashboardUrl)}">Open protected admin dashboard</a></p><p style="color:#64748b;font-size:12px">${escapeHtml(websiteUrl)}</p></td></tr></table></div>`;
  return { to: env.ADMIN_NOTIFICATION_EMAIL?.trim() ?? "", subject, text, html };
}

export function notificationConfiguration(env: Environment) {
  const enabled = env.EMAIL_NOTIFICATIONS_ENABLED?.trim().toLowerCase() === "true";
  // Treat every non-Production context as Preview so an unset Vercel marker cannot route real mail.
  const preview = env.VERCEL_ENV !== "production";
  const safePreviewRecipient = env.EMAIL_PREVIEW_TEST_INBOX?.trim();
  const from = env.EMAIL_FROM?.trim();
  const replyTo = env.EMAIL_REPLY_TO?.trim();
  const configured = enabled && Boolean(env.RESEND_API_KEY?.trim()) && validSender(from) && (!replyTo || validEmailAddress(replyTo));
  return { enabled, preview, safePreviewRecipient, from, replyTo, configured };
}

export function notificationSuppressionReason(
  env: Environment,
  kind: NotificationKind,
  recipient: string,
): NotificationSuppressionReason | null {
  const cfg = notificationConfiguration(env);
  if (!cfg.enabled) return "NOTIFICATIONS_DISABLED";
  if (!env.RESEND_API_KEY?.trim()) return "MISSING_PROVIDER_CONFIGURATION";
  if (!validSender(cfg.from)) return "INVALID_SENDER";
  if (cfg.replyTo && !validEmailAddress(cfg.replyTo)) return "INVALID_REPLY_TO";
  if (cfg.preview) {
    if (!cfg.safePreviewRecipient) return "MISSING_PREVIEW_INBOX";
    if (!validEmailAddress(cfg.safePreviewRecipient)) return "INVALID_PREVIEW_INBOX";
  }
  if (kind === "admin" && !cfg.preview && !validEmailAddress(recipient)) return "INVALID_ADMIN_RECIPIENT";
  if (!validEmailAddress(recipient)) return "RECIPIENT_SUPPRESSED";
  if (!cfg.configured) return "MISSING_PROVIDER_CONFIGURATION";
  return null;
}

export class EmailProviderError extends Error {
  constructor(readonly code: string, readonly retryable: boolean) { super("Email provider request failed."); }
}

export function createLeadNotificationProcessor(deps: {
  env: Environment;
  send: (message: EmailMessage, idempotencyKey: string) => Promise<{ id?: string }>;
  claim: (leadId: string, kind: NotificationKind, now: Date) => Promise<boolean>;
  update: (leadId: string, kind: NotificationKind, patch: Partial<LeadEmailNotificationState>) => Promise<void>;
  now?: () => Date;
}) {
  return async function process(lead: LeadLike, kind: NotificationKind) {
    const now = (deps.now ?? (() => new Date()))();
    const cfg = notificationConfiguration(deps.env);
    const rendered = renderLeadEmail(kind, lead, deps.env);
    const recipient = cfg.preview ? cfg.safePreviewRecipient ?? "" : rendered.to;
    const suppressionReason = notificationSuppressionReason(deps.env, kind, recipient);
    if (suppressionReason) {
      await deps.update(String(lead._id), kind, {
        status: "suppressed",
        nextAttemptAt: null,
        leaseUntil: null,
        lastErrorCode: suppressionReason,
      });
      return;
    }
    const attempt = (lead.emailNotifications?.[kind]?.attempts ?? 0) + 1;
    if (attempt > MAX_ATTEMPTS) {
      await deps.update(String(lead._id), kind, { status: "failed", nextAttemptAt: null, leaseUntil: null, lastErrorCode: "attempt-limit" });
      return;
    }
    if (!await deps.claim(String(lead._id), kind, now)) return;
    try {
      const digest = createHash("sha256").update(`adm-lead/${String(lead._id)}/${kind}`).digest("hex");
      const providerResult = await deps.send({ ...rendered, from: cfg.from!, to: [recipient], ...(cfg.replyTo ? { reply_to: cfg.replyTo } : {}) }, `adm-${digest}`);
      await deps.update(String(lead._id), kind, { status: "accepted", attempts: attempt, lastAttemptAt: now, nextAttemptAt: null, leaseUntil: null, lastErrorCode: "", providerId: providerResult.id ?? "" });
    } catch (error) {
      const retry = error instanceof EmailProviderError && error.retryable && attempt < MAX_ATTEMPTS;
      await deps.update(String(lead._id), kind, {
        status: retry ? "pending" : "failed", attempts: attempt, lastAttemptAt: now,
        nextAttemptAt: retry ? new Date(now.getTime() + RETRY_DELAYS_MS[Math.min(attempt - 1, RETRY_DELAYS_MS.length - 1)]!) : null,
        leaseUntil: null, lastErrorCode: error instanceof EmailProviderError ? error.code : "provider-failed",
      });
    }
  };
}
