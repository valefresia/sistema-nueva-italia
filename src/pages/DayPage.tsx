import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { Link, useNavigate, useParams } from "react-router-dom";
import { salonConfig } from "../config/salon";
import { findReservationConflicts, getReservationEndTime } from "../domain/businessRules";
import type { Reservation } from "../domain/types";
import { useSalonData } from "../hooks/SalonDataContext";
import { formatMoney, formatPhone } from "../utils/format";
import { StatusBadge } from "../components/StatusBadge";

export function DayPage() {
  const { date = "" } = useParams();
  const { clients, reservations } = useSalonData();
  const navigate = useNavigate();
  const parsedDate = parseISO(date);
  const isPast = date < format(new Date(), "yyyy-MM-dd");

  function getShiftReservation(shiftId: Reservation["shift"], startTime: string) {
    const candidate = { date, startTime, endTime: getReservationEndTime(shiftId, 0) };
    return findReservationConflicts(candidate, reservations).sort((a, b) => a.date.localeCompare(b.date))[0];
  }

  return (
    <section className="page-section">
      <div className="page-heading">
        <div><Link className="back-link" to="/calendario">← Calendario</Link><p className="eyebrow">{isPast ? "Historial" : "Agenda"}</p><h1>{format(parsedDate, "EEEE d 'de' MMMM", { locale: es })}</h1><p className="muted">{isPast ? "Consultá los eventos de este día." : "Revisá la disponibilidad y organizá tus eventos."}</p></div>
        {!isPast && <button className="button button-primary desktop-only" onClick={() => navigate(`/reserva/nueva/${date}`)}>＋ Nueva reserva</button>}
      </div>
      <div className="shift-list">
        {salonConfig.shifts.map((shift) => {
          const reservation = getShiftReservation(shift.id, shift.startTime);
          const client = reservation ? clients.find((item) => item.id === reservation.clientId) : undefined;
          const directShift = reservation?.shift === shift.id;
          return (
            <article key={shift.id} className={`shift-card${reservation ? " occupied" : " available"}`}>
              <div className="shift-card-head">
                <div><p className="eyebrow">{shift.startTime} – {shift.endTime}</p><h2>{shift.name}</h2></div>
                {reservation ? <StatusBadge status={isPast && reservation.status !== "cancelado" ? "pasado" : reservation.status} /> : <StatusBadge status="libre" />}
              </div>
              {reservation && client ? (
                <div className="shift-reservation">
                  {!directShift && <p className="overlap-note">↳ Ocupado por hora extra de otro evento</p>}
                  <p className="client-name">{client.nombre} {client.apellido}</p>
                  <p className="muted">{formatPhone(client.telefono)} · {reservation.eventType}</p>
                  <div className="reservation-meta"><span>◷ {reservation.startTime}–{reservation.endTime}</span><span>♙ {reservation.guests} invitados</span></div>
                  <div className="shift-card-foot"><span>Saldo <strong>{formatMoney(Math.max(0, reservation.total - reservation.payments.reduce((sum, item) => sum + item.amount, 0)))}</strong></span><Link className="text-link" to={`/reserva/${reservation.id}`}>Ver reserva →</Link></div>
                </div>
              ) : reservation ? <p className="muted">Hay una reserva vinculada a este turno.</p> : (
                <div className="shift-empty"><p>Este turno está disponible.</p>{!isPast && <button className="button button-primary button-full" onClick={() => navigate(`/reserva/nueva/${date}/${shift.id}`)}>Reservar {shift.name.toLowerCase()}</button>}</div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
