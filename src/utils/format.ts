import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

const moneyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

export const formatMoney = (amount: number) => moneyFormatter.format(amount);
export const formatDate = (date: string, pattern = "EEEE d 'de' MMMM") =>
  format(parseISO(date), pattern, { locale: es });
export const formatDateTime = (date: string) => format(parseISO(date), "dd/MM/yyyy", { locale: es });

export function phoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const national = digits.startsWith("54") ? digits.slice(2) : digits;
  const withoutAreaZero = national.startsWith("0") ? national.slice(1) : national;
  const withoutMobilePrefix = withoutAreaZero.startsWith("15")
    ? withoutAreaZero.slice(2)
    : withoutAreaZero.replace(/^(\d{2,4})15/, "$1");
  return `549${withoutMobilePrefix}`;
}

export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return phone;
}
