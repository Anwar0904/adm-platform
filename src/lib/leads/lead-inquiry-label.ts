export type LeadInquiryType = "contact" | "consultation";

export function leadInquiryLabel(inquiryType?: LeadInquiryType): string {
    return inquiryType === "consultation"
        ? "Consultation request"
        : "Contact inquiry";
}
