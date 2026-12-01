import { useMemo, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { format, parseISO, compareDesc } from "date-fns";
import { es } from "date-fns/locale";
import { useSalonData } from "../hooks/SalonDataContext";
import type { Client } from "../domain/types";
import { isValidArgentinaPhone, normalizeArgentinaPhone } from "../domain/businessRules";
import { formatDate, formatMoney, formatPhone } from "../utils/format";
import { StatusBadge } from "../components/StatusBadge";

export function ClientsPage() {
  const { clients, reservations, saveClient } = useSalonData();
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const filtered = useMemo(() => clients.filter((client) =>
    `${client.nombre} ${client.apellido} ${client.telefono}`.toLocaleLowerCase("es-AR").includes(query.toLocaleLowerCase("es-AR")),
  ).sort((a, b) => a.apellido.localeCompare(b.apellido, "es")), [clients, query]);

  async function addClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formElement = event.currentTarget;
    const data = new FormData(formElement);
    const nombre = String(data.get("nombre") ?? "").trim();
    const apellido = String(data.get("apellido") ?? "").trim();
    const telefono = String(data.get("telefono") ?? "").trim();
    const digits = normalizeArgentinaPhone(telefono);
    if (nombre.length < 2 || apellido.length < 2 || !isValidArgentinaPhone(telefono)) {
      setError("Completá nombre, apellido y un teléfono argentino válido.");
      return;
    }
    if (clients.some((item) => normalizeArgentinaPhone(item.telefono) === digits)) {
      setError("Ya hay un cliente registrado con ese teléfono.");
      return;
    }
    const client: Client = {
      id: crypto.randomUUID(),
      nombre,
      apellido,
      telefono,
      email: String(data.get("email") ?? "") || undefined,
      notas: String(data.get("notas") ?? "") || undefined,
      createdAt: new Date().toISOString(),
    };
    try {
      await saveClient(client);
      setSaved("Cliente agregado a la agenda.");
      setShowForm(false);
      formElement.reset();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar el cliente.");
    }
  }

  return (
    <section className="page-section">
      <div className="page-heading desktop-heading"><div><p className="eyebrow">Agenda de contactos</p><h1>Clientes</h1><p className="muted">{clients.length} clientes registrados</p></div><button className="button button-primary" onClick={() => setShowForm((value) => !value)}>＋ Agregar cliente</button></div>
      {saved && <div className="notice notice-success" role="status">{saved}</div>}
      {showForm && <form className="form-card client-form" onSubmit={addClient}><div className="card-title-row"><h2>Nuevo cliente</h2><button className="icon-button" type="button" aria-label="Cerrar formulario" onClick={() => setShowForm(false)}>×</button></div><div className="form-grid"><label className="field"><span>Nombre *</span><input className="text-input" name="nombre" required /></label><label className="field"><span>Apellido *</span><input className="text-input" name="apellido" required /></label><label className="field"><span>Teléfono *</span><input className="text-input" name="telefono" type="tel" required /></label><label className="field"><span>Email</span><input className="text-input" name="email" type="email" /></label><label className="field full-width"><span>Notas</span><textarea className="text-input" rows={2} name="notas" /></label></div>{error && <p className="field-error" role="alert">{error}</p>}<button className="button button-primary" type="submit">Guardar cliente</button></form>}
      <label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Buscar clientes por nombre o teléfono" className="text-input" placeholder="Buscar por nombre o teléfono…" value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>⌕</kbd></label>
      {filtered.length === 0 ? <div className="empty-state"><span className="empty-icon">♙</span><h2>{query ? "No encontramos coincidencias" : "Todavía no hay clientes"}</h2><p>{query ? "Probá con otro nombre o número." : "Cuando cargues una reserva, el cliente va a aparecer acá."}</p></div> : (
        <div className="client-list">{filtered.map((client) => {
          const history = reservations.filter((item) => item.clientId === client.id && item.status !== "cancelado").sort((a, b) => compareDesc(parseISO(a.date), parseISO(b.date)));
          const last = history[0];
          return <Link key={client.id} to={`/clientes/${client.id}`} className="client-row"><span className="client-avatar">{client.nombre.charAt(0)}{client.apellido.charAt(0)}</span><span className="client-row-main"><strong>{client.nombre} {client.apellido}</strong><small>{formatPhone(client.telefono)}{client.email ? ` · ${client.email}` : ""}</small></span><span className="client-row-meta"><strong>{history.length} {history.length === 1 ? "reserva" : "reservas"}</strong><small>{last ? `Última: ${formatDate(last.date, "d MMM yyyy")}` : "Sin reservas"}</small></span><span className="row-arrow">›</span></Link>;
        })}</div>
      )}
    </section>
  );
}

export function ClientDetailPage() {
  const { id = "" } = useParams();
  const { clients, reservations } = useSalonData();
  const client = clients.find((item) => item.id === id);
  if (!client) return <div className="empty-state"><h2>No encontramos este cliente</h2><Link className="button button-primary" to="/clientes">Volver a clientes</Link></div>;
  const history = reservations.filter((item) => item.clientId === client.id).sort((a, b) => b.date.localeCompare(a.date));
  const totalPaid = history.reduce((sum, item) => sum + item.payments.reduce((paid, payment) => paid + payment.amount, 0), 0);
  return (
    <section className="page-section">
      <div className="page-heading"><div><Link className="back-link" to="/clientes">← Clientes</Link><p className="eyebrow">Ficha de cliente</p><h1>{client.nombre} {client.apellido}</h1><p className="muted">{formatPhone(client.telefono)}{client.email ? ` · ${client.email}` : ""}</p></div></div>
      <div className="client-summary-stats"><div><small>Reservas</small><strong>{history.filter((item) => item.status !== "cancelado").length}</strong></div><div><small>Total abonado</small><strong>{formatMoney(totalPaid)}</strong></div><div><small>Cliente desde</small><strong>{format(parseISO(client.createdAt), "MMM yyyy", { locale: es })}</strong></div></div>
      {client.notas && <div className="notice notice-info">Nota: {client.notas}</div>}
      <div className="card-title-row section-title"><h2>Historial de eventos</h2></div>
      {history.length === 0 ? <div className="empty-state"><p>Todavía no tiene reservas.</p></div> : <div className="client-history">{history.map((item) => <Link className="history-row" to={`/reserva/${item.id}`} key={item.id}><div className="history-date"><strong>{format(parseISO(item.date), "d")}</strong><small>{format(parseISO(item.date), "MMM", { locale: es })}</small></div><div className="history-content"><strong>{item.eventType} · {item.startTime}–{item.endTime}</strong><small>{item.guests} invitados · {formatMoney(item.total)}</small></div><StatusBadge status={item.status} /><span className="row-arrow">›</span></Link>)}</div>}
    </section>
  );
}
