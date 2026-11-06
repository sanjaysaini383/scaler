import {
  User,
  Type,
  CalendarDays,
  Hash,
  Phone,
  MapPin,
  IdCard,
  Mail,
  Home,
  ListChecks,
  IndianRupee,
  ToggleLeft,
} from "lucide-react";
import type { FieldType } from "@/forms/types";

const icons = {
  name: User,
  text: Type,
  date: CalendarDays,
  number: Hash,
  phone: Phone,
  pincode: MapPin,
  aadhaar: IdCard,
  email: Mail,
  address: Home,
  choice: ListChecks,
  money: IndianRupee,
  yesno: ToggleLeft,
} satisfies Record<FieldType, typeof User>;

export function FieldTypeIcon({ type, className }: { type: FieldType; className?: string }) {
  const Icon = icons[type] ?? Type;
  return <Icon className={className} aria-hidden />;
}
