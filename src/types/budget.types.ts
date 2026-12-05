import { Currency } from "@/enums";

export interface IBudget {
  amount?: number;
  min?: number;
  max?: number;
  currency: Currency;
}
