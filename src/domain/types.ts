import type { EventType, ShiftId } from "../config/salon";

export type ReservationStatus = "pendiente" | "señado" | "confirmado" | "cancelado";
export type PaymentMethod = "Efectivo" | "Transferencia" | "Otro";

export interface Client {
  id: string;
  nombre: string;
  apellido: string;
  telefono: string;
  email?: string;
  notas?: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  amount: number;
  date: string;
  method: PaymentMethod;
}

export interface ReservationExtra {
  name: string;
  price: number;
}

export interface Reservation {
  id: string;
  clientId: string;
  eventType: EventType;
  date: string;
  shift: ShiftId;
  startTime: string;
  endTime: string;
  extraHours: number;
  guests: number;
  status: ReservationStatus;
  basePrice: number;
  extrasTotal: number;
  extraHoursTotal: number;
  total: number;
  deposit: number;
  payments: Payment[];
  extras: ReservationExtra[];
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReservationDraft {
  clientId: string;
  eventType: EventType;
  date: string;
  shift: ShiftId;
  extraHours: number;
  guests: number;
  extras: ReservationExtra[];
  deposit: number;
  notes: string;
  createdBy: string;
}

export interface ReservationConflict {
  reservation: Reservation;
  overlapsBuffer: boolean;
}
