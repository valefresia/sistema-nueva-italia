import type { ReservationStatus } from "../domain/types";

const labels: Record<ReservationStatus | "libre" | "pasado", string> = {
  pendiente: "◷ Pendiente · sin seña",
  señado: "◉ Señado",
  confirmado: "✓ Confirmado · pagado",
  cancelado: "× Cancelado",
  libre: "○ Libre",
  pasado: "↗ Pasado",
};

export function StatusBadge({ status }: { status: ReservationStatus | "libre" | "pasado" }) {
  return <span className={`status-badge status-${status}`}>{labels[status]}</span>;
}
