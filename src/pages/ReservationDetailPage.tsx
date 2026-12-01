import { useState, type FormEvent } from "react";
import { format } from "date-fns";
import { Link, useParams } from "react-router-dom";
import { salonConfig } from "../config/salon";
import type { PaymentMethod, Reservation, ReservationStatus } from "../domain/types";
import { useSalonData } from "../hooks/SalonDataContext";
import { formatDate, formatDateTime, formatMoney, formatPhone, phoneForWhatsApp } from "../utils/format";
import { StatusBadge } from "../components/StatusBadge";

export function ReservationDetailPage() {
  const { id = "" } = useParams();
  const { clients, reservations, saveReservation } = useSalonData();
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Transferencia");
  const [message, setMessage] = useState("");
  const foundReservation = reservations.find((item) => item.id === id);
  const client = clients.find((item) => item.id === foundReservation?.clientId);

  if (!foundReservation || !client) return <div className="empty-state"><h2>No encontramos esta reserva</h2><Link className="button button-primary" to="/calendario">Volver al calendario</Link></div>;
  const reservation = foundReservation;

  const paid = reservation.payments.reduce((sum, item) => sum + item.amount, 0);
  const balance = Math.max(0, reservation.total - paid);
  const shift = salonConfig.shifts.find((item) => item.id === reservation.shift);

  async function updateReservation(changes: Partial<Reservation>) {
    try {
      await saveReservation({ ...reservation, ...changes, updatedAt: new Date().toISOString() });
      setMessage("Listo, guardamos los cambios.");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "No se pudo actualizar la reserva.");
    }
  }

  async function registerPayment(event: FormEvent) {
    event.preventDefault();
    const amount = Number(paymentAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage("Ingresá un monto mayor a cero.");
      return;
    }
    if (amount > balance) {
      setMessage(`El saldo pendiente es ${formatMoney(balance)}. El pago no puede superarlo.`);
      return;
    }
    const nextPayments = [...reservation.payments, {
      id: crypto.randomUUID(),
      amount,
      date: format(new Date(), "yyyy-MM-dd"),
      method: paymentMethod,
    }];
    const nextPaid = nextPayments.reduce((sum, payment) => sum + payment.amount, 0);
    const status: ReservationStatus = nextPaid >= reservation.total ? "confirmado" : "señado";
    await updateReservation({ payments: nextPayments, status });
    setPaymentAmount("");
  }

  const whatsappText = `Hola ${client.nombre}, te escribimos de Salón Nueva Italia para confirmar tu evento del ${formatDate(reservation.date)} de ${reservation.startTime} a ${reservation.endTime}. ¡Cualquier consulta estamos acá!`;
  const whatsappUrl = `https://wa.me/${phoneForWhatsApp(client.telefono)}?text=${encodeURIComponent(whatsappText)}`;

  return (
    <section className="page-section detail-page">
      <div className="page-heading">
        <div><Link className="back-link" to={`/dia/${reservation.date}`}>← Agenda del día</Link><p className="eyebrow">{reservation.eventType} · {shift?.name}</p><h1>{client.nombre} {client.apellido}</h1><p className="muted">{formatDate(reservation.date)} · {reservation.startTime}–{reservation.endTime}</p></div>
        <div className="heading-actions"><StatusBadge status={reservation.status} /><Link className="button button-secondary" to={`/reserva/${reservation.id}/editar`}>Editar</Link></div>
      </div>
      {message && <div className={`notice ${message.startsWith("No ") || message.startsWith("El saldo") || message.startsWith("Ingresá") ? "notice-error" : "notice-success"}`} role="status">{message}</div>}
      <div className="detail-grid">
        <div className="detail-main">
          <article className="form-card">
            <h2>Datos del evento</h2>
            <div className="detail-info-grid">
              <div><small>Cliente</small><strong>{client.nombre} {client.apellido}</strong></div>
              <div><small>Teléfono</small><strong>{formatPhone(client.telefono)}</strong></div>
              <div><small>Fecha</small><strong>{formatDate(reservation.date)}</strong></div>
              <div><small>Horario</small><strong>{reservation.startTime}–{reservation.endTime}</strong></div>
              <div><small>Tipo de evento</small><strong>{reservation.eventType}</strong></div>
              <div><small>Invitados</small><strong>{reservation.guests} personas</strong></div>
              <div><small>Turno</small><strong>{shift?.name}</strong></div>
              <div><small>Cargó la reserva</small><strong>{reservation.createdBy}</strong></div>
            </div>
            {reservation.notes && <div className="notes-block"><small>Notas</small><p>{reservation.notes}</p></div>}
            <a className="button button-whatsapp" href={whatsappUrl} target="_blank" rel="noreferrer">◉ Escribir por WhatsApp</a>
          </article>
          <article className="form-card">
            <div className="card-title-row"><div><h2>Pagos</h2><p className="muted">Saldo pendiente: <strong className={balance > 0 ? "text-danger" : "text-success"}>{formatMoney(balance)}</strong></p></div></div>
            {reservation.payments.length === 0 ? <p className="empty-inline">Todavía no se registraron pagos.</p> : (
              <div className="payment-list">
                {reservation.payments.map((payment) => <div className="payment-row" key={payment.id}><div><strong>{formatMoney(payment.amount)}</strong><small>{formatDateTime(payment.date)} · {payment.method}</small></div><span className="payment-check">✓</span></div>)}
              </div>
            )}
            {reservation.status !== "cancelado" && balance > 0 && <form className="payment-form" onSubmit={registerPayment}>
              <label className="field"><span>Nuevo pago</span><input className="text-input" type="number" min="1" max={balance} step="1000" placeholder="Monto en pesos" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} /></label>
              <label className="field"><span>Medio</span><select className="text-input" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}>{salonConfig.paymentMethods.map((method) => <option key={method}>{method}</option>)}</select></label>
              <button className="button button-primary payment-submit">Registrar pago</button>
            </form>}
          </article>
        </div>
        <aside className="detail-aside">
          <article className="form-card price-breakdown">
            <h2>Desglose</h2>
            <div className="price-line"><span>Turno {shift?.name.toLowerCase()}</span><strong>{formatMoney(reservation.basePrice)}</strong></div>
            {reservation.extraHours > 0 && <div className="price-line"><span>{reservation.extraHours} horas extra</span><strong>{formatMoney(reservation.extraHoursTotal)}</strong></div>}
            {reservation.extras.map((extra) => <div className="price-line" key={extra.name}><span>{extra.name}</span><strong>{formatMoney(extra.price)}</strong></div>)}
            <div className="price-total"><span>Total</span><strong>{formatMoney(reservation.total)}</strong></div>
            <div className="price-line"><span>Pagado</span><strong>{formatMoney(paid)}</strong></div>
            <div className="price-line balance-line"><span>Saldo pendiente</span><strong>{formatMoney(balance)}</strong></div>
          </article>
          <article className="form-card">
            <h2>Estado de la reserva</h2>
            <label className="field"><span>Estado</span><select className="text-input" value={reservation.status} onChange={(event) => void updateReservation({ status: event.target.value as ReservationStatus })}><option value="pendiente">Pendiente · sin seña</option><option value="señado">Señado</option><option value="confirmado">Confirmado · pagado</option><option value="cancelado">Cancelado</option></select></label>
            {reservation.status !== "cancelado" && <button className="button button-danger-outline button-full" onClick={() => { if (window.confirm("¿Querés cancelar esta reserva? El turno va a quedar disponible.")) void updateReservation({ status: "cancelado" }); }}>Cancelar reserva</button>}
          </article>
        </aside>
      </div>
    </section>
  );
}
