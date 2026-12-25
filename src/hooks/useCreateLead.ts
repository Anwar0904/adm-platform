"use client";

import { useCallback, useRef, useState } from "react";

import { createLead, type CreateLeadPayload } from "@/services/lead.client";

export function useCreateLead() {
    const inFlight = useRef(false);
    const [isPending, setIsPending] = useState(false);
    const [isError, setIsError] = useState(false);

    const mutate = useCallback((payload: CreateLeadPayload, callbacks?: {
        onSuccess?: () => void;
        onError?: () => void;
    }) => {
        if (inFlight.current) return;

        inFlight.current = true;
        setIsPending(true);
        setIsError(false);

        void createLead(payload).then(() => {
            callbacks?.onSuccess?.();
        }).catch(() => {
            setIsError(true);
            callbacks?.onError?.();
        }).finally(() => {
            inFlight.current = false;
            setIsPending(false);
        });
    }, []);

    return { mutate, isPending, isError };
}
