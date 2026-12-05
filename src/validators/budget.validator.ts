import { Currency } from "@/enums";
import { z } from "zod";



export const BudgetSchema = z.object({
    amount: z.number().min(0).optional(),
    min: z.number().min(0).optional(),
    max: z.number().min(0).optional(),
    currency: z.enum(Currency),
    type: z.enum(["fixed", "range"]).optional(),
}).refine((budget) => budget.amount !== undefined || budget.min !== undefined || budget.max !== undefined, {
    message: "Provide an amount or range.",
});
