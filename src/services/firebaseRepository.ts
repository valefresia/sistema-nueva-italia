import { getApps, initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { collection, deleteDoc, doc, getDocs, getFirestore, setDoc, type Firestore } from "firebase/firestore";
import type { Client, Reservation } from "../domain/types";
import type { ClientRepository, ReservationRepository, SalonRepository } from "./repositories";
import { firebaseConfig } from "./firebaseConfig";

let databasePromise: Promise<Firestore> | undefined;

function getDatabase(): Promise<Firestore> {
  if (!databasePromise) {
    databasePromise = (async () => {
      const app = getApps()[0] ?? initializeApp(firebaseConfig);
      const auth = getAuth(app);
      if (!auth.currentUser) await signInAnonymously(auth);
      return getFirestore(app);
    })().catch((error: unknown) => {
      databasePromise = undefined;
      throw error;
    });
  }
  return databasePromise;
}

const clean = <T extends object>(data: T): T =>
  JSON.parse(JSON.stringify(data)) as T;

class FirestoreClientRepository implements ClientRepository {
  async listClients(): Promise<Client[]> {
    const snapshot = await getDocs(collection(await getDatabase(), "clients"));
    return snapshot.docs.map((item) => item.data() as Client);
  }

  async saveClient(client: Client): Promise<void> {
    await setDoc(doc(await getDatabase(), "clients", client.id), clean(client));
  }
}

class FirestoreReservationRepository implements ReservationRepository {
  async listReservations(): Promise<Reservation[]> {
    const snapshot = await getDocs(collection(await getDatabase(), "reservations"));
    return snapshot.docs.map((item) => item.data() as Reservation);
  }

  async saveReservation(reservation: Reservation): Promise<void> {
    await setDoc(doc(await getDatabase(), "reservations", reservation.id), clean(reservation));
  }

  async removeReservation(id: string): Promise<void> {
    await deleteDoc(doc(await getDatabase(), "reservations", id));
  }
}

export class FirestoreSalonRepository implements SalonRepository {
  clients = new FirestoreClientRepository();
  reservations = new FirestoreReservationRepository();
}
