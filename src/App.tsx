import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { PinGate } from "./components/PinGate";
import { CalendarPage } from "./pages/CalendarPage";
import { DayPage } from "./pages/DayPage";
import { ReservationFormPage } from "./pages/ReservationFormPage";
import { ReservationDetailPage } from "./pages/ReservationDetailPage";
import { ClientsPage, ClientDetailPage } from "./pages/ClientsPage";
import { TodayPage } from "./pages/TodayPage";
import { SummaryPage } from "./pages/SummaryPage";
import { useSalonData } from "./hooks/SalonDataContext";

function DataState() {
  const { loading, error, refresh } = useSalonData();
  if (loading) return <div className="loading-screen"><span className="spinner" /><p>Preparando la agenda…</p></div>;
  if (error) return <div className="loading-screen"><div className="error-card"><h1>Uy, no pudimos abrir la agenda</h1><p>{error}</p><button className="button button-primary" onClick={() => void refresh()}>Intentar de nuevo</button></div></div>;
  return (
    <PinGate>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/calendario" replace />} />
          <Route path="/calendario" element={<CalendarPage />} />
          <Route path="/dia/:date" element={<DayPage />} />
          <Route path="/reserva/nueva/:date/:shift?" element={<ReservationFormPage />} />
          <Route path="/reserva/:id/editar" element={<ReservationFormPage />} />
          <Route path="/reserva/:id" element={<ReservationDetailPage />} />
          <Route path="/hoy" element={<TodayPage />} />
          <Route path="/clientes" element={<ClientsPage />} />
          <Route path="/clientes/:id" element={<ClientDetailPage />} />
          <Route path="/resumen" element={<SummaryPage />} />
          <Route path="*" element={<Navigate to="/calendario" replace />} />
        </Route>
      </Routes>
    </PinGate>
  );
}

export function App() {
  return <DataState />;
}
