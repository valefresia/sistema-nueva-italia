# Salón Nueva Italia

Aplicación responsive para administrar reservas, clientes y pagos del salón. Está pensada para Emiliano y Conti, con navegación táctil, textos en español rioplatense y una pantalla inicial con PIN compartido.

## Requisitos

- Node.js 20 o superior
- npm

## Puesta en marcha

```bash
npm install
npm run dev
```

Abrí la URL que informa Vite. El PIN de muestra es `1234`; se puede cambiar en `.env`. La sesión queda recordada en ese dispositivo. La selección de quién usa la app se registra en cada reserva.

Otros comandos:

```bash
npm test       # reglas de negocio
npm run build  # chequeo TypeScript y compilación de producción
npm run preview
```

## Modo demo y Firebase

Sin una configuración Firebase completa, los datos se guardan en `localStorage` del dispositivo. El modo demo carga automáticamente tres clientes y seis reservas de ejemplo en el primer uso. Los datos no se sincronizan entre dispositivos.

Para usar Firestore:

1. Copiá `.env.example` como `.env`.
2. Completá las variables `VITE_FIREBASE_*` con la configuración de una app web de Firebase. El modo Firebase se activa cuando están informadas todas.
3. En Firebase Authentication, habilitá el proveedor **Anónimo**.
4. Publicá las reglas de Firestore sugeridas más abajo.
5. Reiniciá Vite después de editar `.env`.

La app inicia sesión anónima en segundo plano, sin pedir usuario ni contraseña. El PIN compartido solo controla la interfaz; no es una credencial de seguridad. Las reglas basadas en `request.auth != null` permiten el acceso a clientes anónimos de tu proyecto, por lo que no aíslan los datos frente a terceros que conozcan el `projectId`. Para información sensible o acceso realmente privado, hace falta incorporar autenticación/validación del lado del servidor y restringir quién puede leer y escribir.

### Reglas iniciales de Firestore

Estas reglas requieren que el cliente tenga una sesión Firebase (la app usa autenticación anónima). Son una base de partida, **no** reemplazan reglas de autorización por usuario ni validaciones del lado del servidor:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /clients/{clientId} {
      allow read, write: if request.auth != null;
    }
    match /reservations/{reservationId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

No uses reglas `allow read, write: if true` en un proyecto con datos reales. Considerá también activar App Check, monitorear el uso y configurar alertas de presupuesto.

## Configuración del salón

Los valores editables están centralizados en [`src/config/salon.ts`](./src/config/salon.ts):

- `shifts`: nombre, hora de inicio/fin y precio base de Mañana, Tarde y Noche.
- `weekdayPrices`: precio opcional por día de semana (`0` domingo … `6` sábado).
- `baseDurationHours`, `extraHourPrice` y `bufferMinutes`.
- `maxGuests`, `extras`, `eventTypes` y las personas que cargan reservas.

El horario de fin de la reserva se calcula desde la hora de inicio configurada, la duración base y las horas adicionales. Si un evento ocupa otro turno, el formulario lo advierte; si se superpone con una reserva existente, no permite guardarlo. Los turnos cancelados dejan de bloquear disponibilidad y permanecen en el historial.

## Estructura principal

```text
src/
  components/   elementos compartidos, navegación, PIN y estados
  config/       configuración editable del salón
  domain/       modelos y reglas de negocio puras con pruebas
  hooks/        contexto de datos de la app
  pages/        calendario, día, reserva, clientes y resumen
  services/     contratos y adaptadores localStorage / Firestore
  utils/        formato de fechas, teléfonos y moneda
```

## Consideraciones

- Los importes de ejemplo son ilustrativos: reemplazalos antes de usar la app.
- La validación de superposición se ejecuta en el cliente. Para concurrencia segura entre varios dispositivos, trasladá esa validación a una transacción/control de servidor.
- Firestore persiste documentos en las colecciones `clients` y `reservations`.
- Las reglas puras se prueban con Vitest: cálculo de precios, cruce de medianoche, bloqueo de fechas y detección de clientes recurrentes.
