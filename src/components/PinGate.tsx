import { useState, type FormEvent } from "react";
import { salonConfig } from "../config/salon";

const PIN_KEY = "nueva-italia.pin-ok";
const STAFF_KEY = "nueva-italia.staff";

export function PinGate({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = useState(localStorage.getItem(PIN_KEY) === "true");
  const [selectedStaff, setSelectedStaff] = useState(localStorage.getItem(STAFF_KEY) ?? "");
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState("");

  function submitPin(event: FormEvent) {
    event.preventDefault();
    const expected = import.meta.env.VITE_SHARED_PIN || "1234";
    if (pin !== expected) {
      setMessage("Ese PIN no coincide. Probá de nuevo.");
      setPin("");
      return;
    }
    localStorage.setItem(PIN_KEY, "true");
    setUnlocked(true);
    setMessage("");
  }

  function selectStaff(name: string) {
    localStorage.setItem(STAFF_KEY, name);
    setSelectedStaff(name);
  }

  if (!unlocked) {
    return (
      <main className="gate-screen">
        <form className="gate-card" onSubmit={submitPin}>
          <div className="gate-logo">NI</div>
          <p className="eyebrow">Bienvenidos</p>
          <h1>Salón Nueva Italia</h1>
          <p className="muted">Ingresá el PIN compartido para abrir la agenda.</p>
          <label className="field-label" htmlFor="shared-pin">PIN</label>
          <input id="shared-pin" className="text-input pin-input" type="password" inputMode="numeric" autoComplete="current-password" value={pin} onChange={(event) => setPin(event.target.value)} required />
          {message && <p className="field-error" role="alert">{message}</p>}
          <button className="button button-primary button-full" type="submit">Continuar</button>
          <p className="hint">Modo de muestra: PIN 1234 (cambialo en <code>.env</code>).</p>
        </form>
      </main>
    );
  }

  if (!selectedStaff) {
    return (
      <main className="gate-screen">
        <div className="gate-card">
          <div className="gate-logo">NI</div><p className="eyebrow">Un último paso</p>
          <h1>¿Quién está usando la app?</h1>
          <p className="muted">Así queda registrado quién cargó cada reserva.</p>
          <div className="staff-options">{salonConfig.staff.map((name) => <button key={name} className="staff-button" onClick={() => selectStaff(name)}><span className="staff-avatar">{name.charAt(0)}</span>{name}<span aria-hidden="true">→</span></button>)}</div>
          <button className="text-button" onClick={() => { localStorage.removeItem(PIN_KEY); setUnlocked(false); }}>Volver al PIN</button>
        </div>
      </main>
    );
  }
  return children;
}
