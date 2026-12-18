import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { hasValidCronAuthorization } from "@/lib/email/cron-auth";
import { LeadNotificationService } from "@/services/email/lead-notification.service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!hasValidCronAuthorization(request.headers.get("authorization"), process.env.CRON_SECRET)) return Response.json({ success: false }, { status: 401 });
  try {
    await connectDB();
    const processed = await LeadNotificationService.processDue(25);
    return Response.json({ success: true, processed }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    console.error("[email-notifications] Retry processing failed.");
    return Response.json({ success: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
