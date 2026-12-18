import "server-only";

import { Types } from "mongoose";
import { Lead } from "@/models/lead.model";
import type { LeadEmailNotificationState } from "@/types/lead.types";
import { createLeadNotificationProcessor, type LeadLike, type NotificationKind } from "./lead-notification-core";
import { sendResendEmail } from "./resend-email.service";

const LEASE_MS = 60_000;

function notificationPath(kind: NotificationKind, key: keyof LeadEmailNotificationState) {
  return `emailNotifications.${kind}.${key}`;
}

export class LeadNotificationService {
  static async process(leadId: string, kinds: NotificationKind[] = ["admin", "customer"]) {
    const lead = await Lead.findById(leadId).select("fullName email phone company website projectTitle projectType timeline preferredContact serviceInterestLabels budgetLabel message inquiryType createdAt emailNotifications").lean();
    if (!lead) return;
    const env = process.env;
    const processor = createLeadNotificationProcessor({
      env,
      send: (message, key) => sendResendEmail(message, env.RESEND_API_KEY!, key),
      claim: async (id, kind, now) => {
        const keyStatus = notificationPath(kind, "status");
        const keyNext = notificationPath(kind, "nextAttemptAt");
        const keyLease = notificationPath(kind, "leaseUntil");
        const attempts = ((lead.emailNotifications as Record<string, { attempts?: number }> | undefined)?.[kind]?.attempts ?? 0) + 1;
        const result = await Lead.collection.findOneAndUpdate({
          _id: new Types.ObjectId(id),
          $or: [
            { [keyStatus]: "pending", $or: [{ [keyNext]: null }, { [keyNext]: { $lte: now } }] },
            { [keyStatus]: "sending", [keyLease]: { $lte: now } },
          ],
        }, { $set: { [keyStatus]: "sending", [keyLease]: new Date(now.getTime() + LEASE_MS), [keyNext]: null, [notificationPath(kind, "attempts")]: attempts, [notificationPath(kind, "lastAttemptAt")]: now } }, { returnDocument: "after" });
        return Boolean(result);
      },
      update: async (id, kind, patch) => {
        const update: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(patch)) update[notificationPath(kind, key as keyof LeadEmailNotificationState)] = value;
        await Lead.collection.updateOne({ _id: new Types.ObjectId(id) }, { $set: update });
      },
    });
    for (const kind of kinds) await processor(lead as unknown as LeadLike, kind);
  }

  static async processDue(limit = 25) {
    const now = new Date();
    const due = await Lead.find({ isDeleted: false, $or: [
      { "emailNotifications.admin.status": "pending", $or: [{ "emailNotifications.admin.nextAttemptAt": null }, { "emailNotifications.admin.nextAttemptAt": { $lte: now } }] },
      { "emailNotifications.customer.status": "pending", $or: [{ "emailNotifications.customer.nextAttemptAt": null }, { "emailNotifications.customer.nextAttemptAt": { $lte: now } }] },
      { "emailNotifications.admin.status": "sending", "emailNotifications.admin.leaseUntil": { $lte: now } },
      { "emailNotifications.customer.status": "sending", "emailNotifications.customer.leaseUntil": { $lte: now } },
    ] }).select("_id").limit(limit).lean();
    for (const lead of due) await this.process(String(lead._id));
    return due.length;
  }
}
