import { after, NextRequest } from "next/server";

import PublicContentService from "@/services/public-content.service";
import { PublicContactSchema } from "@/validators/public.validator";
import { createPublicInquiryHandler } from "@/lib/api/public-inquiry-handler";
import { isPublicInquiryRateLimited } from "@/lib/security/public-inquiry-rate-limit";
import { LeadNotificationService } from "@/services/email/lead-notification.service";
import { scheduleLeadNotification } from "@/services/email/lead-notification-dispatch";

const handleContact = createPublicInquiryHandler({
  schema: PublicContactSchema,
  action: "contact",
  isLimited: isPublicInquiryRateLimited,
  submit: (data, submissionKey) => PublicContentService.submitContact(data, submissionKey),
  afterSubmit: async (lead) => {
    scheduleLeadNotification(lead, after, (id) => LeadNotificationService.process(id), () => {
      console.error("[public-inquiry] Deferred notification processing failed; retry worker will recover it.");
    });
  },
});

export async function POST(request: NextRequest) {
  return handleContact(request);
}
