import { NextRequest } from "next/server";

import PublicContentService from "@/services/public-content.service";
import { PublicConsultationSchema } from "@/validators/public.validator";
import { createPublicInquiryHandler } from "@/lib/api/public-inquiry-handler";
import { isPublicInquiryRateLimited } from "@/lib/security/public-inquiry-rate-limit";
import { LeadNotificationService } from "@/services/email/lead-notification.service";

const handleConsultation = createPublicInquiryHandler({
  schema: PublicConsultationSchema,
  action: "consultation",
  isLimited: isPublicInquiryRateLimited,
  submit: (data, submissionKey) => PublicContentService.submitConsultation(data, submissionKey),
  afterSubmit: async (lead) => {
    if (lead && typeof lead === "object" && "_id" in lead) await LeadNotificationService.process(String(lead._id));
  },
});

export async function POST(request: NextRequest) {
  return handleConsultation(request);
}
