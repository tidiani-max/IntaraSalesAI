import { BusinessType } from "@/types";

export const ORDER_TYPES: BusinessType[] = ["products_seller", "fnb", "service_information"];
export const BOOKING_TYPES: BusinessType[] = [
  "fnb", "service_information", "transport", "health",
  "education", "real_estate", "events", "travel_packages",
];

export function hasOrderFlow(t: BusinessType | null | undefined): boolean {
  return !!t && ORDER_TYPES.includes(t);
}
export function hasBookingFlow(t: BusinessType | null | undefined): boolean {
  return !!t && BOOKING_TYPES.includes(t);
}