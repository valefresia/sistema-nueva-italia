export type ShiftId = "manana" | "tarde" | "noche";
export type EventType =
  | "Cumpleaños"
  | "15 años"
  | "Casamiento"
  | "Bautismo"
  | "Corporativo"
  | "Otro";

export interface ShiftConfig {
  id: ShiftId;
  name: string;
  startTime: string;
  endTime: string;
  basePrice: number;
  weekdayPrices?: Partial<Record<number, number>>;
}

export interface ExtraConfig {
  name: string;
  price?: number;
}

export const salonConfig = {
  name: "Salón Nueva Italia",
  baseDurationHours: 3,
  extraHourPrice: 25000,
  bufferMinutes: 0,
  maxGuests: 120,
  shifts: [
    { id: "manana", name: "Mañana", startTime: "10:00", endTime: "13:00", basePrice: 120000 },
    { id: "tarde", name: "Tarde", startTime: "15:00", endTime: "18:00", basePrice: 150000 },
    {
      id: "noche",
      name: "Noche",
      startTime: "21:00",
      endTime: "00:00",
      basePrice: 190000,
      weekdayPrices: { 5: 220000, 6: 240000 },
    },
  ] satisfies ShiftConfig[],
  extras: [
    { name: "Mozos", price: 30000 },
    { name: "DJ", price: 45000 },
    { name: "Decoración", price: 25000 },
    { name: "Mesas extra", price: 10000 },
  ] satisfies ExtraConfig[],
  eventTypes: ["Cumpleaños", "15 años", "Casamiento", "Bautismo", "Corporativo", "Otro"] as EventType[],
  paymentMethods: ["Efectivo", "Transferencia", "Otro"] as const,
  staff: ["Emiliano", "Conti"] as const,
};
