import { NextRequest } from "next/server";

import PublicContentService from "@/services/public-content.service";
import { PublicContactSchema } from "@/validators/public.validator";
import { createPublicInquiryHandler } from "@/lib/api/public-inquiry-handler";
import { isPublicInquiryRateLimited } from "@/lib/security/public-inquiry-rate-limit";

const handleContact = createPublicInquiryHandler({
  schema: PublicContactSchema,
  action: "contact",
  isLimited: isPublicInquiryRateLimited,
  submit: (data, submissionKey) => PublicContentService.submitContact(data, submissionKey),
});

export async function POST(request: NextRequest) {
  return handleContact(request);
}
