import type { FormSchema } from "../types";
import { BANK_ACCOUNT_FORM } from "./bank";
import { RATION_CARD_FORM } from "./ration";
import { SCHOLARSHIP_FORM } from "./scholarship";

export const SAMPLE_FORMS: FormSchema[] = [BANK_ACCOUNT_FORM, RATION_CARD_FORM, SCHOLARSHIP_FORM];

export function getSampleForm(id: string): FormSchema | undefined {
  return SAMPLE_FORMS.find((f) => f.id === id);
}

export { BANK_ACCOUNT_FORM, RATION_CARD_FORM, SCHOLARSHIP_FORM };
