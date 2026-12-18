import { NextRequest } from "next/server";

import PublicContentService from "@/services/public-content.service";
import { PublicConsultationSchema } from "@/validators/public.validator";
import { createPublicInquiryHandler } from "@/lib/api/public-inquiry-handler";
import { isPublicInquiryRateLimited } from "@/lib/security/public-inquiry-rate-limit";

const handleConsultation = createPublicInquiryHandler({
  schema: PublicConsultationSchema,
  action: "consultation",
  isLimited: isPublicInquiryRateLimited,
  submit: (data, submissionKey) => PublicContentService.submitConsultation(data, submissionKey),
});

export async function POST(request: NextRequest) {
  return handleConsultation(request);
}
