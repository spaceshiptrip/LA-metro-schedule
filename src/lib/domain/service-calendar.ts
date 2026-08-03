import type { ServiceCategory, ServiceDate } from "./types";

export function serviceCategoryForDate(serviceDate: ServiceDate): ServiceCategory {
  const [year, month, day] = serviceDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = date.getUTCDay();

  if (dayOfWeek === 0) {
    return "sunday-holiday";
  }

  if (dayOfWeek === 6) {
    return "saturday";
  }

  return "weekday";
}
