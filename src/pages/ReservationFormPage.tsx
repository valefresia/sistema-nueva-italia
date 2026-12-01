import { z } from "zod";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { addDays, format, parseISO } from "date-fns";
import { Link, useNavigate, useParams } from "react-router-dom";
import { salonConfig, type EventType, type ShiftId } from "../config/salon";
import { buildReservationTiming, calculateReservationPrice, findReservationConflicts, getRecurringClientCount, isReservationDateAllowed, isValidArgentinaPhone, normalizeArgentinaPhone } from "../domain/businessRules";
import type { Client, Reservation, ReservationExtra } from "../domain/types";
import { useSalonData } from "../hooks/SalonDataContext";
import { formatDate, formatMoney } from "../utils/format";

const formSchema = z.object({
  clientId: z.string().optional(),
  nombre: z.string().trim().min(2, "Ingresá el nombre del cliente."),
  apellido: z.string().trim().min(2, "Ingresá el apellido."),
  telefono: z.string().refine(isValidArgentinaPhone, "Revisá el teléfono. Ingresá un número argentino válido."),
  email: z.string().email("El email no parece válido.").or(z.literal("")),
  eventType: z.enum(salonConfig.eventTypes as [EventType, ...EventType[]]),
  date: z.string().min(1, "Elegí la fecha del evento."),
  shift: z.enum(["manana", "tarde", "noche"]),
  extraHours: z.number().int().min(0).max(12),
  guests: z.number().int().min(1, "Ingresá al menos un invitado.").max(salonConfig.maxGuests, `El máximo es ${salonConfig.maxGuests} invitados.`),
  selectedExtras: z.array(z.string()),
  deposit: z.number().min(0, "La seña no puede ser negativa."),
  notes: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

const cleanPhone = normalizeArgentinaPhone;
const makeId = () => crypto.randomUUID();

export function ReservationFormPage() {
  const { date: routeDate, shift: routeShift, id } = useParams();
  const { clients, reservations, saveClient, saveReservation } = useSalonData();
  const navigate = useNavigate();
  const existing = reservations.find((item) => item.id === id);
  const isEditing = Boolean(id);
  const [formError, setFormError] = useState("");
  const initialClient = existing ? clients.find((client) => client.id === existing.clientId) : undefined;
  const defaultValues: FormValues = {
    clientId: existing?.clientId ?? "",
    nombre: initialClient?.nombre ?? "",
    apellido: initialClient?.apellido ?? "",
    telefono: initialClient?.telefono ?? "",
    email: initialClient?.email ?? "",
    eventType: existing?.eventType ?? "Cumpleaños",
    date: existing?.date ?? routeDate ?? "",
    shift: existing?.shift ?? (routeShift as ShiftId | undefined) ?? "manana",
    extraHours: existing?.extraHours ?? 0,
    guests: existing?.guests ?? 1,
    selectedExtras: existing?.extras.map((item) => item.name) ?? [],
    deposit: existing?.deposit ?? 0,
    notes: existing?.notes ?? "",
  };
  const { register, handleSubmit, watch, setValue, setError, formState: { errors } } = useForm<FormValues>({ defaultValues });
  const values = watch();
  const selectedClient = clients.find((client) => client.id === values.clientId);
  const recurringCount = selectedClient ? getRecurringClientCount(selectedClient, reservations, values.date) : 0;
  const extras: ReservationExtra[] = salonConfig.extras
    .filter((extra) => values.selectedExtras?.includes(extra.name))
    .map((extra) => ({ name: extra.name, price: extra.price ?? 0 }));
  const price = useMemo(
    () => calculateReservationPrice(values.date || new Date().toISOString().slice(0, 10), values.shift, values.extraHours, extras),
    [values.date, values.shift, values.extraHours, values.selectedExtras],
  );
  const timing = buildReservationTiming({ shift: values.shift, extraHours: values.extraHours });
  const shift = salonConfig.shifts.find((item) => item.id === values.shift)!;
  const candidateInterval = { date: values.date, startTime: shift.startTime, endTime: timing.endTime };
  const conflicts = values.date
    ? findReservationConflicts(candidateInterval, reservations, existing?.id)
    : [];
  const spilloverShifts = values.date
    ? [
      ...salonConfig.shifts.map((item) => ({ shift: item, date: values.date })),
      ...salonConfig.shifts.map((item) => ({ shift: item, date: format(addDays(parseISO(values.date), 1), "yyyy-MM-dd") })),
    ].filter(({ shift: item, date }) => !(date === values.date && item.id === values.shift)
      && findReservationConflicts(candidateInterval, [{ date, startTime: item.startTime, endTime: item.endTime }]).length > 0)
    : [];

  useEffect(() => {
    if (!values.telefono) return;
    const match = clients.find((client) => cleanPhone(client.telefono) === cleanPhone(values.telefono));
    if (!match) {
      if (values.clientId) setValue("clientId", "");
      return;
    }
    if (values.clientId !== match.id) {
      setValue("clientId", match.id);
      setValue("nombre", match.nombre);
      setValue("apellido", match.apellido);
      setValue("email", match.email ?? "");
    }
  }, [values.telefono, clients, values.clientId, setValue]);

  if (isEditing && !existing) {
    return <div className="empty-state"><h2>No encontramos esta reserva</h2><Link className="button button-primary" to="/calendario">Volver al calendario</Link></div>;
  }

  async function onSubmit(unparsed: FormValues) {
    setFormError("");
    const parsed = formSchema.safeParse(unparsed);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0] as keyof FormValues;
        if (key) setError(key, { message: issue.message });
      });
      return;
    }
    const form = parsed.data;
    if (!isEditing && !isReservationDateAllowed(form.date, form.shift)) {
      setFormError(form.date < format(new Date(), "yyyy-MM-dd")
        ? "No se pueden crear reservas para fechas pasadas."
        : "Ese turno ya empezó. Elegí uno que todavía no haya comenzado.");
      return;
    }
    const duplicate = clients.find((client) => cleanPhone(client.telefono) === cleanPhone(form.telefono) && client.id !== form.clientId);
    if (duplicate) {
      setFormError("Ese teléfono ya pertenece a un cliente. Revisá los datos antes de continuar.");
      return;
    }
    const client: Client = {
      id: form.clientId || makeId(),
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      telefono: form.telefono.trim(),
      email: form.email || undefined,
      notas: selectedClient?.notas,
      createdAt: selectedClient?.createdAt ?? new Date().toISOString(),
    };
    const existingPayments = existing?.payments ?? [];
    const newDeposit = !existing && form.deposit > 0
      ? [{ id: makeId(), amount: form.deposit, date: format(new Date(), "yyyy-MM-dd"), method: "Transferencia" as const }]
      : existingPayments;
    const reservation: Reservation = {
      id: existing?.id ?? makeId(),
      clientId: client.id,
      eventType: form.eventType,
      date: form.date,
      shift: form.shift,
      ...buildReservationTiming(form),
      extraHours: form.extraHours,
      guests: form.guests,
      status: existing?.status ?? (form.deposit > 0 ? "señado" : "pendiente"),
      ...calculateReservationPrice(form.date, form.shift, form.extraHours, extras),
      deposit: existing?.deposit ?? form.deposit,
      payments: newDeposit,
      extras,
      notes: form.notes.trim(),
      createdBy: existing?.createdBy ?? localStorage.getItem("nueva-italia.staff") ?? "Emiliano",
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const overlapping = findReservationConflicts(reservation, reservations, reservation.id);
    if (overlapping.length > 0) {
      const conflict = overlapping[0];
      const conflictClient = clients.find((item) => item.id === conflict.clientId);
      setFormError(`No se puede guardar: el horario se superpone con ${conflictClient ? `${conflictClient.nombre} ${conflictClient.apellido}` : "otra reserva"} (${conflict.startTime}–${conflict.endTime}).`);
      return;
    }
    try {
      await saveClient(client);
      await saveReservation(reservation);
      navigate(`/reserva/${reservation.id}`);
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : "No se pudo guardar la reserva.");
    }
  }

  const fieldError = (name: keyof FormValues) => errors[name]?.message;
  return (
    <section className="page-section">
      <div className="page-heading"><div><Link className="back-link" to={existing ? `/reserva/${existing.id}` : `/dia/${values.date}`}>← Volver</Link><p className="eyebrow">{isEditing ? "Modificar evento" : "Nueva reserva"}</p><h1>{isEditing ? "Editar reserva" : "Reservar el salón"}</h1><p className="muted">{values.date ? formatDate(values.date) : "Completá los datos del evento."}</p></div></div>
      <form className="reservation-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form-main">
          <section className="form-card">
            <div className="form-section-title"><span className="step-number">1</span><div><h2>Datos del cliente</h2><p>Con el teléfono buscamos clientes que ya vinieron.</p></div></div>
            <div className="form-grid">
              <label className="field full-width"><span>Teléfono <b>*</b></span><input className="text-input" type="tel" inputMode="tel" placeholder="11 2345 6789" {...register("telefono")} />{fieldError("telefono") && <small className="field-error">{fieldError("telefono")}</small>}</label>
              {selectedClient && <div className="recurring-callout">↻ Cliente recurrente: {recurringCount} {recurringCount === 1 ? "reserva anterior" : "reservas anteriores"}</div>}
              <label className="field"><span>Nombre <b>*</b></span><input className="text-input" {...register("nombre")} />{fieldError("nombre") && <small className="field-error">{fieldError("nombre")}</small>}</label>
              <label className="field"><span>Apellido <b>*</b></span><input className="text-input" {...register("apellido")} />{fieldError("apellido") && <small className="field-error">{fieldError("apellido")}</small>}</label>
              <label className="field full-width"><span>Email (opcional)</span><input className="text-input" type="email" {...register("email")} />{fieldError("email") && <small className="field-error">{fieldError("email")}</small>}</label>
            </div>
          </section>
          <section className="form-card">
            <div className="form-section-title"><span className="step-number">2</span><div><h2>Detalles del evento</h2><p>Elegí fecha, turno y cantidad de invitados.</p></div></div>
            <div className="form-grid">
              <label className="field"><span>Fecha <b>*</b></span><input className="text-input" type="date" min={format(new Date(), "yyyy-MM-dd")} {...register("date")} />{fieldError("date") && <small className="field-error">{fieldError("date")}</small>}</label>
              <label className="field"><span>Tipo de evento</span><select className="text-input" {...register("eventType")}>{salonConfig.eventTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
              <div className="field full-width"><span>Turno <b>*</b></span><div className="shift-choice">{salonConfig.shifts.map((item) => <label key={item.id} className={`shift-option${values.shift === item.id ? " selected" : ""}`}><input type="radio" value={item.id} {...register("shift")} /><strong>{item.name}</strong><small>{item.startTime}–{item.endTime}</small></label>)}</div>{fieldError("shift") && <small className="field-error">{fieldError("shift")}</small>}</div>
              <label className="field"><span>Invitados (máx. {salonConfig.maxGuests})</span><input className="text-input" type="number" min="1" max={salonConfig.maxGuests} {...register("guests", { valueAsNumber: true })} />{fieldError("guests") && <small className="field-error">{fieldError("guests")}</small>}</label>
              <div className="field"><span>Horas adicionales</span><div className="stepper"><button type="button" aria-label="Quitar una hora" onClick={() => setValue("extraHours", Math.max(0, values.extraHours - 1))}>−</button><strong>{values.extraHours}</strong><button type="button" aria-label="Agregar una hora" onClick={() => setValue("extraHours", Math.min(12, values.extraHours + 1))}>＋</button><small>hora{values.extraHours === 1 ? "" : "s"}</small></div></div>
              {spilloverShifts.length > 0 && <div className={`notice ${conflicts.length > 0 ? "notice-error" : "notice-warning"} full-width`}>{conflicts.length > 0 ? "El horario adicional se superpone con una reserva existente." : `Esta reserva va a ocupar también el turno ${spilloverShifts.map(({ shift: item, date }) => `${item.name}${date !== values.date ? " del día siguiente" : ""}`).join(" y ")}. Ese turno quedará marcado como ocupado.`}</div>}
            </div>
          </section>
          <section className="form-card">
            <div className="form-section-title"><span className="step-number">3</span><div><h2>Extras y seña</h2><p>Agregá servicios y registrá el pago inicial.</p></div></div>
            <div className="extras-list">{salonConfig.extras.map((extra) => <label key={extra.name} className="extra-option"><input type="checkbox" value={extra.name} {...register("selectedExtras")} /><span><strong>{extra.name}</strong><small>{extra.price ? formatMoney(extra.price) : "A consultar"}</small></span></label>)}</div>
            <label className="field deposit-field"><span>Seña inicial</span><div className="money-input"><span>$</span><input className="text-input" type="number" min="0" step="1000" disabled={isEditing} {...register("deposit", { valueAsNumber: true })} /></div>{isEditing && <small className="muted">Para registrar otro pago, usá el botón en la ficha de reserva.</small>}</label>
            <label className="field"><span>Notas</span><textarea className="text-input" rows={3} placeholder="Detalles para tener en cuenta…" {...register("notes")} /></label>
          </section>
        </div>
        <aside className="price-summary">
          <h2>Resumen de precio</h2>
          <div className="price-line"><span>Turno {shift.name.toLowerCase()}</span><strong>{formatMoney(price.basePrice)}</strong></div>
          {values.extraHours > 0 && <div className="price-line"><span>{values.extraHours} h extra</span><strong>{formatMoney(price.extraHoursTotal)}</strong></div>}
          {extras.map((extra) => <div className="price-line" key={extra.name}><span>{extra.name}</span><strong>{formatMoney(extra.price)}</strong></div>)}
          <div className="price-total"><span>Total</span><strong>{formatMoney(price.total)}</strong></div>
          <p className="muted">Horario: {shift.startTime} a {timing.endTime}{timing.endTime <= shift.startTime ? " del día siguiente" : ""}</p>
          {Number.isFinite(values.deposit) && values.deposit > 0 && <div className="price-line"><span>Saldo después de la seña</span><strong>{formatMoney(Math.max(0, price.total - values.deposit))}</strong></div>}
          {formError && <p className="field-error" role="alert">{formError}</p>}
          <button className="button button-primary button-full" type="submit">{isEditing ? "Guardar cambios" : "Confirmar reserva"}</button>
          <p className="summary-footnote">La reserva queda como pendiente hasta registrar una seña.</p>
        </aside>
        <div className="mobile-submit"><div><small>Total</small><strong>{formatMoney(price.total)}</strong></div><button className="button button-primary" type="submit">{isEditing ? "Guardar" : "Reservar"}</button></div>
      </form>
    </section>
  );
}
