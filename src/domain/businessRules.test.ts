import { describe, expect, it } from "vitest";
import { calculateReservationPrice, findReservationConflicts, getRecurringClientCount, isReservationDateAllowed, isValidArgentinaPhone } from "./businessRules";
import type { Client, Reservation } from "./types";

const reservation = (overrides: Partial<Reservation>): Reservation => ({
  id: "r1",
  clientId: "c1",
  eventType: "Cumpleaños",
  date: "2026-12-05",
  shift: "noche",
  startTime: "21:00",
  endTime: "00:00",
  extraHours: 0,
  guests: 40,
  status: "pendiente",
  basePrice: 190000,
  extrasTotal: 0,
  extraHoursTotal: 0,
  total: 190000,
  deposit: 0,
  payments: [],
  extras: [],
  notes: "",
  createdBy: "Emiliano",
  createdAt: "2026-01-01T10:00:00.000Z",
  updatedAt: "2026-01-01T10:00:00.000Z",
  ...overrides,
});

describe("reglas de reservas", () => {
  it("calcula el precio por día, horas extra y adicionales", () => {
    expect(
      calculateReservationPrice("2026-12-05", "noche", 2, [{ name: "DJ", price: 45000 }]),
    ).toEqual({ basePrice: 240000, extraHoursTotal: 50000, extrasTotal: 45000, total: 335000 });
  });

  it("detecta superposición real entre eventos que cruzan medianoche", () => {
    const overnight = reservation({ endTime: "01:00", extraHours: 1 });
    const nextMorning = reservation({
      id: "r2",
      date: "2026-12-06",
      shift: "manana",
      startTime: "10:00",
      endTime: "13:00",
    });
    expect(findReservationConflicts(nextMorning, [overnight])).toHaveLength(0);

    const afterMidnight = { ...nextMorning, startTime: "00:30", endTime: "02:00" };
    expect(findReservationConflicts(afterMidnight, [overnight])).toHaveLength(1);
  });

  it("bloquea días pasados y turnos de hoy que ya empezaron", () => {
    const now = new Date(2026, 11, 5, 15, 30);
    expect(isReservationDateAllowed("2026-12-04", "noche", now)).toBe(false);
    expect(isReservationDateAllowed("2026-12-05", "tarde", now)).toBe(false);
    expect(isReservationDateAllowed("2026-12-05", "noche", now)).toBe(true);
  });

  it("aplica el margen entre eventos y omite reservas canceladas", () => {
    const previous = reservation({ shift: "manana", startTime: "10:00", endTime: "13:00" });
    const next = { date: previous.date, startTime: "13:15", endTime: "16:15" };
    expect(findReservationConflicts(next, [previous], undefined, 30)).toHaveLength(1);
    expect(findReservationConflicts(next, [previous], undefined, 0)).toHaveLength(0);
    expect(findReservationConflicts(next, [{ ...previous, status: "cancelado" }], undefined, 30)).toHaveLength(0);
  });

  it("normaliza teléfonos argentinos en formato nacional e internacional", () => {
    expect(isValidArgentinaPhone("011 15 3456-7890")).toBe(true);
    expect(isValidArgentinaPhone("+54 9 11 3456-7890")).toBe(true);
    expect(isValidArgentinaPhone("123")).toBe(false);
  });

  it("cuenta reservas previas activas del mismo cliente", () => {
    const client: Client = {
      id: "c1",
      nombre: "Ana",
      apellido: "Pérez",
      telefono: "1134567890",
      createdAt: "2026-01-01T10:00:00.000Z",
    };
    expect(
      getRecurringClientCount(client, [
        reservation({ status: "confirmado" }),
        reservation({ id: "r2", status: "cancelado" }),
      ]),
    ).toBe(1);
  });
});
