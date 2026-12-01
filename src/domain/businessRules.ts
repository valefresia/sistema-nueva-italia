import { format, parseISO } from "date-fns";
import { salonConfig, type ShiftConfig, type ShiftId } from "../config/salon";
import type { Client, Reservation, ReservationDraft } from "./types";

const minutesFromTime = (time: string): number => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const timeFromMinutes = (minutes: number): string =>
  `${String(Math.floor(((minutes % 1440) + 1440) % 1440 / 60)).padStart(2, "0")}:${String(
    ((minutes % 1440) + 1440) % 1440 % 60,
  ).padStart(2, "0")}`;

export function calculateReservationPrice(
  date: string,
  shiftId: ShiftId,
  extraHours: number,
  extras: ReservationDraft["extras"],
) {
  const shift: ShiftConfig | undefined = salonConfig.shifts.find((item) => item.id === shiftId);
  if (!shift) throw new Error(`Turno no configurado: ${shiftId}`);
  const weekdayPrice = shift.weekdayPrices?.[parseISO(date).getDay()];
  const basePrice = weekdayPrice ?? shift.basePrice;
  const extraHoursTotal = extraHours * salonConfig.extraHourPrice;
  const extrasTotal = extras.reduce((sum, extra) => sum + extra.price, 0);

  return {
    basePrice,
    extraHoursTotal,
    extrasTotal,
    total: basePrice + extraHoursTotal + extrasTotal,
  };
}

export function getReservationEndTime(shiftId: ShiftId, extraHours: number): string {
  const shift: ShiftConfig | undefined = salonConfig.shifts.find((item) => item.id === shiftId);
  if (!shift) throw new Error(`Turno no configurado: ${shiftId}`);
  return timeFromMinutes(minutesFromTime(shift.startTime) + salonConfig.baseDurationHours * 60 + extraHours * 60);
}

export function isReservationDateAllowed(date: string, shiftId: ShiftId, now = new Date()): boolean {
  const today = format(now, "yyyy-MM-dd");
  if (date < today) return false;
  if (date > today) return true;
  const shift = salonConfig.shifts.find((item) => item.id === shiftId);
  if (!shift) return false;
  const currentMinute = now.getHours() * 60 + now.getMinutes();
  return minutesFromTime(shift.startTime) > currentMinute;
}

export function normalizeArgentinaPhone(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("54")) digits = digits.slice(2);
  if (digits.startsWith("9")) digits = digits.slice(1);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.replace(/^(\d{2,4})15(\d{6,8})$/, "$1$2");
}

export function isValidArgentinaPhone(phone: string): boolean {
  return normalizeArgentinaPhone(phone).length === 10;
}

function dayIndex(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

function reservationInterval(reservation: Pick<Reservation, "date" | "startTime" | "endTime">) {
  const start = dayIndex(reservation.date) * 1440 + minutesFromTime(reservation.startTime);
  let end = dayIndex(reservation.date) * 1440 + minutesFromTime(reservation.endTime);
  if (end <= start) end += 1440;
  return { start, end };
}

export function findReservationConflicts<
  T extends Pick<Reservation, "date" | "startTime" | "endTime"> & Partial<Pick<Reservation, "id" | "status">>,
>(
  candidate: Pick<Reservation, "date" | "startTime" | "endTime">,
  reservations: T[],
  excludeId?: string,
  bufferMinutes = salonConfig.bufferMinutes,
): T[] {
  const interval = reservationInterval(candidate);
  return reservations.filter((reservation) => {
    if (reservation.id === excludeId || reservation.status === "cancelado") return false;
    const other = reservationInterval(reservation);
    return interval.start < other.end + bufferMinutes && other.start < interval.end + bufferMinutes;
  });
}

export function getRecurringClientCount(client: Client, reservations: Reservation[], beforeDate?: string): number {
  return reservations.filter((reservation) => reservation.clientId === client.id
    && reservation.status !== "cancelado"
    && (!beforeDate || reservation.date < beforeDate))
    .length;
}

export function getAvailableShiftStart(shift: ShiftId): string {
  const config: ShiftConfig | undefined = salonConfig.shifts.find((item) => item.id === shift);
  if (!config) throw new Error(`Turno no configurado: ${shift}`);
  return config.startTime;
}

export function buildReservationTiming(draft: Pick<ReservationDraft, "shift" | "extraHours">) {
  const startTime = getAvailableShiftStart(draft.shift);
  return {
    startTime,
    endTime: getReservationEndTime(draft.shift, draft.extraHours),
  };
}

