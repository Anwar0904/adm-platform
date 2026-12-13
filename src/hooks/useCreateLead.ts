"use client";

import { useMutation } from "@tanstack/react-query";

import { createLead } from "@/services/lead.client";

export function useCreateLead() {
    return useMutation({
        mutationFn: createLead,
    });
}
