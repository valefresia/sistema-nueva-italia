import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, isToday, startOfMonth, startOfWeek, subMonths } from "date-fns";
import { es } from "date-fns/locale";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { salonConfig } from "../config/salon";
import { findReservationConflicts, getReservationEndTime } from "../domain/businessRules";
import { useSalonData } from "../hooks/SalonDataContext";

export function CalendarPage() {
  const [month, setMonth] = useState(startOfMonth(new Date()));
  const { reservations } = useSalonData();
  const navigate = useNavigate();
  const firstDay = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
  const lastDay = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: firstDay, end: lastDay });
  const todayKey = format(new Date(), "yyyy-MM-dd");

  return (
    <section className="page-section">
      <div className="page-heading desktop-heading">
        <div><p className="eyebrow">Agenda del salón</p><h1>Calendario</h1><p className="muted">Elegí un día para consultar o reservar tus turnos.</p></div>
        <button className="button button-secondary" onClick={() => { setMonth(startOfMonth(new Date())); navigate(`/dia/${todayKey}`); }}>Ir a hoy</button>
      </div>
      <div className="calendar-panel">
        <div className="calendar-toolbar">
          <button className="icon-button" aria-label="Mes anterior" onClick={() => setMonth((value) => subMonths(value, 1))}>‹</button>
          <h2>{format(month, "MMMM yyyy", { locale: es })}</h2>
          <button className="icon-button" aria-label="Mes siguiente" onClick={() => setMonth((value) => addMonths(value, 1))}>›</button>
          <button className="button button-small button-secondary calendar-today" onClick={() => setMonth(startOfMonth(new Date()))}>Hoy</button>
        </div>
        <div className="calendar-grid calendar-weekdays" aria-hidden="true">
          {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => <span key={day}>{day}</span>)}
        </div>
        <div className="calendar-grid">
          {days.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const active = reservations.filter((item) => item.date === key && item.status !== "cancelado");
            return (
              <button
                key={key}
                className={`calendar-day${isSameMonth(day, month) ? "" : " outside-month"}${key < todayKey ? " past-day" : ""}${isToday(day) ? " today" : ""}`}
                onClick={() => navigate(`/dia/${key}`)}
                aria-label={`${format(day, "d MMMM", { locale: es })}, ${active.length} reservas`}
              >
                <span className="calendar-date">{format(day, "d")}</span>
                <span className="calendar-dots">
                  {salonConfig.shifts.map((shift) => {
                    const booked = findReservationConflicts({
                      date: key,
                      startTime: shift.startTime,
                      endTime: getReservationEndTime(shift.id, 0),
                    }, reservations).length > 0;
                    return <i key={shift.id} className={booked ? "dot booked" : "dot"} title={`${shift.name}: ${booked ? "ocupado" : "libre"}`} />;
                  })}
                </span>
                {active.length > 0 && <small>{active.length} {active.length === 1 ? "evento" : "eventos"}</small>}
              </button>
            );
          })}
        </div>
        <div className="calendar-legend"><span><i className="dot booked" /> Turno reservado</span><span><i className="dot" /> Libre</span><span className="muted">Los días anteriores se pueden consultar.</span></div>
      </div>
    </section>
  );
}
