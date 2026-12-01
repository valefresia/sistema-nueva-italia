import type { Client, Reservation } from "../domain/types";

export interface ClientRepository {
  listClients(): Promise<Client[]>;
  saveClient(client: Client): Promise<void>;
}

export interface ReservationRepository {
  listReservations(): Promise<Reservation[]>;
  saveReservation(reservation: Reservation): Promise<void>;
  removeReservation(id: string): Promise<void>;
}

export interface SalonRepository {
  clients: ClientRepository;
  reservations: ReservationRepository;
}
