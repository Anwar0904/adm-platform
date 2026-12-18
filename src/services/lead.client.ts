import axios from "axios";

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
    const { data } = await axios.post(
        "/api/public/contact",
        payloadData,
        { headers: { "Idempotency-Key": submissionKey } }
    );

    return data;
}
