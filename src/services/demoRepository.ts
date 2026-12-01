import { addDays, format } from "date-fns";
import type { Client, Reservation } from "../domain/types";
import { buildReservationTiming, calculateReservationPrice } from "../domain/businessRules";
import type { ClientRepository, ReservationRepository, SalonRepository } from "./repositories";

const CLIENTS_KEY = "nueva-italia.clients.v1";
const RESERVATIONS_KEY = "nueva-italia.reservations.v1";
const nowIso = new Date().toISOString();
const dateAt = (offset: number) => format(addDays(new Date(), offset), "yyyy-MM-dd");

const seedClients: Client[] = [
  { id: "client-ana", nombre: "Ana", apellido: "Pérez", telefono: "1134567890", email: "ana@email.com", createdAt: nowIso },
  { id: "client-marcos", nombre: "Marcos", apellido: "Giménez", telefono: "1145678901", createdAt: nowIso },
  { id: "client-laura", nombre: "Laura", apellido: "Fernández", telefono: "1167890123", notas: "Prefiere contacto por WhatsApp", createdAt: nowIso },
];

function seedReservation(
  id: string,
  clientId: string,
  offset: number,
  shift: Reservation["shift"],
  status: Reservation["status"],
  extraHours = 0,
  guests = 50,
): Reservation {
  const date = dateAt(offset);
  const extras = id === "demo-3" ? [{ name: "DJ", price: 45000 }] : [];
  const draft = { shift, extraHours };
  const timing = buildReservationTiming(draft);
  const pricing = calculateReservationPrice(date, shift, extraHours, extras);
  return {
    id,
    clientId,
    eventType: "Cumpleaños",
    date,
    shift,
    ...timing,
    extraHours,
    guests,
    status,
    ...pricing,
    deposit: status === "pendiente" ? 0 : 50000,
    payments: status === "pendiente" ? [] : [{ id: `${id}-payment`, amount: 50000, date: nowIso.slice(0, 10), method: "Transferencia" }],
    extras,
    notes: "",
    createdBy: "Emiliano",
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

const seedReservations: Reservation[] = [
  seedReservation("demo-1", "client-ana", 2, "manana", "señado"),
  seedReservation("demo-2", "client-marcos", 3, "tarde", "confirmado"),
  seedReservation("demo-3", "client-laura", 5, "noche", "pendiente", 1, 80),
  seedReservation("demo-4", "client-ana", 8, "tarde", "confirmado"),
  seedReservation("demo-5", "client-marcos", 10, "manana", "cancelado"),
  seedReservation("demo-6", "client-laura", 12, "noche", "señado"),
];

function readStorage<T>(key: string, initial: T[]): T[] {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) {
      localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(stored) as T[];
  } catch (error) {
    throw new Error("No pudimos leer los datos guardados en este dispositivo.", { cause: error });
  }
}

function writeStorage<T>(key: string, data: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    throw new Error("No pudimos guardar los cambios. Revisá el espacio disponible del dispositivo.", { cause: error });
  }
}

class LocalStorageClientRepository implements ClientRepository {
  async listClients(): Promise<Client[]> {
    return readStorage(CLIENTS_KEY, seedClients);
  }

  async saveClient(clientOrReservation: Client): Promise<void> {
    const current = await this.listClients();
    const updated = current.some((item) => item.id === clientOrReservation.id)
      ? current.map((item) => (item.id === clientOrReservation.id ? clientOrReservation : item))
      : [...current, clientOrReservation];
    writeStorage(CLIENTS_KEY, updated);
  }
}

class LocalStorageReservationRepository implements ReservationRepository {
  async listReservations(): Promise<Reservation[]> {
    return readStorage(RESERVATIONS_KEY, seedReservations);
  }

  async saveReservation(reservation: Reservation): Promise<void> {
    const current = await this.listReservations();
    const updated = current.some((item) => item.id === reservation.id)
      ? current.map((item) => (item.id === reservation.id ? reservation : item))
      : [...current, reservation];
    writeStorage(RESERVATIONS_KEY, updated);
  }

  async removeReservation(id: string): Promise<void> {
    const current = await this.listReservations();
    writeStorage(RESERVATIONS_KEY, current.filter((item) => item.id !== id));
  }
}

export class LocalStorageSalonRepository implements SalonRepository {
  clients = new LocalStorageClientRepository();
  reservations = new LocalStorageReservationRepository();
}
