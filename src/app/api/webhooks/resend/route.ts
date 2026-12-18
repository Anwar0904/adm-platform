import { connectDB } from "@/lib/db";
import { Lead } from "@/models/lead.model";
import { verifyResendWebhookSignature } from "@/lib/email/resend-webhook-signature";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim();
  if (!secret) return Response.json({ success: false }, { status: 503 });
  const rawBody = await request.text();
  if (rawBody.length > 64 * 1024 || !verifyResendWebhookSignature(rawBody, request.headers, secret)) {
    return Response.json({ success: false }, { status: 400 });
  }

  let event: unknown;
  try { event = JSON.parse(rawBody); } catch { return Response.json({ success: false }, { status: 400 }); }
  if (typeof event !== "object" || event === null || !("type" in event) || !("data" in event)) {
    return Response.json({ success: false }, { status: 400 });
  }
  const body = event as { type?: unknown; data?: { email_id?: unknown; id?: unknown } };
  if (body.type !== "email.delivered") return Response.json({ success: true }, { status: 200 });
  const emailId = typeof body.data?.email_id === "string" ? body.data.email_id : typeof body.data?.id === "string" ? body.data.id : "";
  if (!emailId || emailId.length > 200) return Response.json({ success: false }, { status: 400 });

  try {
    await connectDB();
    await Lead.collection.updateOne({ "emailNotifications.admin.providerId": emailId, "emailNotifications.admin.status": "accepted" }, { $set: { "emailNotifications.admin.status": "delivered", "emailNotifications.admin.lastErrorCode": "" } });
    await Lead.collection.updateOne({ "emailNotifications.customer.providerId": emailId, "emailNotifications.customer.status": "accepted" }, { $set: { "emailNotifications.customer.status": "delivered", "emailNotifications.customer.lastErrorCode": "" } });
    return Response.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    console.error("[email-webhook] Delivery status update failed.");
    return Response.json({ success: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
