export interface CreateLeadPayload {
    submissionKey: string;
    fullName: string;
    email: string;
    phone?: string;
    company?: string;
    website?: string;
    websiteUrl?: string;

    serviceInterestLabels: string[];

    budget?: string;

    message: string;
}

export async function createLead(
    payload: CreateLeadPayload
) {
    const { submissionKey, ...payloadData } = payload;
    const response = await fetch("/api/public/contact", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": submissionKey,
        },
        body: JSON.stringify(payloadData),
    });

    let result: unknown;
    try {
        result = await response.json();
    } catch {
        throw new Error("The inquiry service returned an unexpected response.");
    }

    if (!response.ok || (typeof result === "object" && result !== null && "success" in result && result.success === false)) {
        const message = typeof result === "object" && result !== null && "message" in result && typeof result.message === "string"
            ? result.message
            : "Unable to submit your inquiry. Please try again.";
        throw new Error(message);
    }

    return result;
}
