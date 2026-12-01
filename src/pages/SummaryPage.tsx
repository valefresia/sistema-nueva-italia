import { endOfMonth, format, parseISO, startOfMonth } from "date-fns";
import { es } from "date-fns/locale";
import { useMemo, useState } from "react";
import { useSalonData } from "../hooks/SalonDataContext";
import { formatMoney } from "../utils/format";

export function SummaryPage() {
  const { reservations } = useSalonData();
  const [month, setMonth] = useState(startOfMonth(new Date()));
  const key = format(month, "yyyy-MM");
  const monthReservations = reservations.filter((item) => item.date.startsWith(key));
  const active = monthReservations.filter((item) => item.status !== "cancelado");
  const collected = reservations.reduce((sum, item) => sum + item.payments
    .filter((payment) => payment.date.startsWith(key))
    .reduce((paid, payment) => paid + payment.amount, 0), 0);
  const pending = active.reduce((sum, item) => sum + Math.max(0, item.total - item.payments.reduce((paid, payment) => paid + payment.amount, 0)), 0);
  const busiestDays = useMemo(() => {
    const days = new Map<string, number>();
    active.forEach((item) => days.set(item.date, (days.get(item.date) ?? 0) + 1));
    return [...days.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [active]);
  return (
    <section className="page-section">
      <div className="page-heading desktop-heading"><div><p className="eyebrow">Números del salón</p><h1>Resumen</h1><p className="muted">Ingresos y ocupación mensual.</p></div></div>
      <div className="summary-month"><button className="icon-button" aria-label="Mes anterior" onClick={() => setMonth((value) => new Date(value.getFullYear(), value.getMonth() - 1, 1))}>‹</button><h2>{format(month, "MMMM yyyy", { locale: es })}</h2><button className="icon-button" aria-label="Mes siguiente" onClick={() => setMonth((value) => new Date(value.getFullYear(), value.getMonth() + 1, 1))}>›</button></div>
      <div className="stats-grid">
        <article className="stat-card stat-blue"><span className="stat-icon">↗</span><small>Cobrado este mes</small><strong>{formatMoney(collected)}</strong><span>Pagos registrados</span></article>
        <article className="stat-card stat-gold"><span className="stat-icon">◷</span><small>Pendiente de cobro</small><strong>{formatMoney(pending)}</strong><span>Saldo de reservas activas</span></article>
        <article className="stat-card stat-lavender"><span className="stat-icon">✦</span><small>Eventos del mes</small><strong>{active.length}</strong><span>{monthReservations.filter((item) => item.status === "cancelado").length} cancelados</span></article>
      </div>
      <div className="summary-columns">
        <article className="form-card">
          <h2>Días más ocupados</h2>
          {busiestDays.length === 0 ? <p className="empty-inline">Todavía no hay eventos este mes.</p> : <div className="busy-days">{busiestDays.map(([date, count], index) => {
            const lastDay = endOfMonth(month).getDate();
            return <div className="busy-day-row" key={date}><span className="rank">0{index + 1}</span><strong>{format(parseISO(date), "EEEE d 'de' MMMM", { locale: es })}</strong><span className="busy-count">{count} {count === 1 ? "evento" : "eventos"}</span><div className="bar-track"><i style={{ width: `${Math.min(100, (count / Math.max(1, lastDay)) * 300)}%` }} /></div></div>;
          })}</div>}
        </article>
        <article className="form-card month-total-card"><h2>Actividad del mes</h2><div className="month-total"><strong>{active.length}</strong><span>eventos agendados</span></div><div className="price-line"><span>Eventos confirmados</span><strong>{active.filter((item) => item.status === "confirmado").length}</strong></div><div className="price-line"><span>Eventos con seña</span><strong>{active.filter((item) => item.status === "señado").length}</strong></div><div className="price-line"><span>Pendientes sin seña</span><strong>{active.filter((item) => item.status === "pendiente").length}</strong></div></article>
      </div>
      <p className="summary-note">Los ingresos corresponden a pagos registrados durante reservas de {format(month, "MMMM", { locale: es })}. Los saldos son el total pendiente de las reservas activas.</p>
    </section>
  );
}
