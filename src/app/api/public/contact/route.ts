import { NextRequest } from "next/server";

import PublicContentService from "@/services/public-content.service";
import { PublicContactSchema } from "@/validators/public.validator";
import { createPublicInquiryHandler } from "@/lib/api/public-inquiry-handler";
import { isPublicInquiryRateLimited } from "@/lib/security/public-inquiry-rate-limit";
import { LeadNotificationService } from "@/services/email/lead-notification.service";

const handleContact = createPublicInquiryHandler({
  schema: PublicContactSchema,
  action: "contact",
  isLimited: isPublicInquiryRateLimited,
  submit: (data, submissionKey) => PublicContentService.submitContact(data, submissionKey),
  afterSubmit: async (lead) => {
    if (lead && typeof lead === "object" && "_id" in lead) await LeadNotificationService.process(String(lead._id));
  },
});

export async function POST(request: NextRequest) {
  return handleContact(request);
}
