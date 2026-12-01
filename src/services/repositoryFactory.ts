import { LocalStorageSalonRepository } from "./demoRepository";
import { isFirebaseConfigured } from "./firebaseConfig";
import type { Client, Reservation } from "../domain/types";
import type { ClientRepository, ReservationRepository, SalonRepository } from "./repositories";

export const repositoryMode: "demo" | "firebase" = isFirebaseConfigured ? "firebase" : "demo";

let firebaseRepositoryPromise: Promise<SalonRepository> | undefined;
function getFirebaseRepository(): Promise<SalonRepository> {
  firebaseRepositoryPromise ??= import("./firebaseRepository").then(
    ({ FirestoreSalonRepository }) => new FirestoreSalonRepository(),
  );
  return firebaseRepositoryPromise;
}

const firebaseClients: ClientRepository = {
  listClients: async (): Promise<Client[]> => (await getFirebaseRepository()).clients.listClients(),
  saveClient: async (client) => (await getFirebaseRepository()).clients.saveClient(client),
};
const firebaseReservations: ReservationRepository = {
  listReservations: async (): Promise<Reservation[]> => (await getFirebaseRepository()).reservations.listReservations(),
  saveReservation: async (reservation) => (await getFirebaseRepository()).reservations.saveReservation(reservation),
  removeReservation: async (id) => (await getFirebaseRepository()).reservations.removeReservation(id),
};
const demoRepository = new LocalStorageSalonRepository();

export const salonRepository: SalonRepository = isFirebaseConfigured
  ? { clients: firebaseClients, reservations: firebaseReservations }
  : demoRepository;
