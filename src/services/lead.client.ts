import axios from "axios";

export interface CreateLeadPayload {
    fullName: string;
    email: string;
    phone?: string;
    company?: string;
    website?: string;

    serviceInterestLabels: string[];

    budget?: string;

    message: string;
}

export async function createLead(
    payload: CreateLeadPayload
) {
    const { data } = await axios.post(
        "/api/public/contact",
        payload
    );

    return data;
}
