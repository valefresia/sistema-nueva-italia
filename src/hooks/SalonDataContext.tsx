import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Client, Reservation } from "../domain/types";
import { salonRepository, repositoryMode } from "../services/repositoryFactory";

interface SalonData {
  clients: Client[];
  reservations: Reservation[];
  loading: boolean;
  error: string;
  mode: "demo" | "firebase";
  refresh: () => Promise<void>;
  saveClient: (client: Client) => Promise<void>;
  saveReservation: (reservation: Reservation) => Promise<void>;
}

const SalonDataContext = createContext<SalonData | null>(null);

export function SalonDataProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [nextClients, nextReservations] = await Promise.all([
        salonRepository.clients.listClients(),
        salonRepository.reservations.listReservations(),
      ]);
      setClients(nextClients);
      setReservations(nextReservations);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No pudimos cargar los datos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const saveClient = useCallback(async (client: Client) => {
    await salonRepository.clients.saveClient(client);
    setClients((items) => items.some((item) => item.id === client.id)
      ? items.map((item) => (item.id === client.id ? client : item))
      : [...items, client]);
  }, []);

  const saveReservation = useCallback(async (reservation: Reservation) => {
    await salonRepository.reservations.saveReservation(reservation);
    setReservations((items) => items.some((item) => item.id === reservation.id)
      ? items.map((item) => (item.id === reservation.id ? reservation : item))
      : [...items, reservation]);
  }, []);

  const value = useMemo(
    () => ({ clients, reservations, loading, error, mode: repositoryMode, refresh, saveClient, saveReservation }),
    [clients, reservations, loading, error, refresh, saveClient, saveReservation],
  );
  return <SalonDataContext.Provider value={value}>{children}</SalonDataContext.Provider>;
}

export function useSalonData(): SalonData {
  const context = useContext(SalonDataContext);
  if (!context) throw new Error("useSalonData debe usarse dentro de SalonDataProvider.");
  return context;
}
