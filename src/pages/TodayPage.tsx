import { addDays, format, isToday, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { Link } from "react-router-dom";
import { useSalonData } from "../hooks/SalonDataContext";
import { isReservationDateAllowed } from "../domain/businessRules";
import { formatMoney, formatPhone } from "../utils/format";
import { StatusBadge } from "../components/StatusBadge";

export function TodayPage() {
  const { clients, reservations } = useSalonData();
  const today = format(new Date(), "yyyy-MM-dd");
  const until = format(addDays(new Date(), 14), "yyyy-MM-dd");
  const upcoming = reservations.filter((item) => item.date >= today && item.date <= until && item.status !== "cancelado" && isReservationDateAllowed(item.date, item.shift))
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
  return (
    <section className="page-section">
      <div className="page-heading desktop-heading"><div><p className="eyebrow">Lo que viene</p><h1>Hoy y próximos eventos</h1><p className="muted">{format(new Date(), "EEEE d 'de' MMMM", { locale: es })}</p></div><Link className="button button-secondary" to={`/dia/${today}`}>Ver agenda de hoy</Link></div>
      {upcoming.length === 0 ? <div className="empty-state"><span className="empty-icon">✦</span><h2>La agenda está tranquila</h2><p>No hay eventos programados para los próximos 14 días.</p><Link className="button button-primary" to="/calendario">Abrir calendario</Link></div> : (
        <div className="upcoming-list">{upcoming.map((reservation) => {
          const client = clients.find((item) => item.id === reservation.clientId);
          const paid = reservation.payments.reduce((sum, payment) => sum + payment.amount, 0);
          const balance = Math.max(0, reservation.total - paid);
          return <Link className={`upcoming-card${balance > 0 ? " has-balance" : ""}`} key={reservation.id} to={`/reserva/${reservation.id}`}><div className="upcoming-date"><strong>{isToday(parseISO(reservation.date)) ? "Hoy" : format(parseISO(reservation.date), "EEE d MMM", { locale: es })}</strong><small>{reservation.startTime}–{reservation.endTime}</small></div><div className="upcoming-info"><strong>{client ? `${client.nombre} ${client.apellido}` : "Cliente"}</strong><small>{reservation.eventType} · {formatPhone(client?.telefono ?? "")} · {reservation.guests} invitados</small></div><div className="upcoming-status"><StatusBadge status={reservation.status} />{balance > 0 && <small className="balance-highlight">Saldo {formatMoney(balance)}</small>}</div><span className="row-arrow">›</span></Link>;
        })}</div>
      )}
    </section>
  );
}
