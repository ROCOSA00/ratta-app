import { addDays, addMonths, daysBetween } from "@/lib/calendar/date-utils";
import { TOGETHER_SINCE } from "@/lib/couple";

/**
 * - "year": el Wrapped del año, como el de Spotify (sale en diciembre y se
 *   queda hasta finales de enero).
 * - "anniversary": el del año de pareja que acaba de terminar (la semana
 *   del aniversario, a partir del primero).
 * - "preview": el resto del año, un adelanto de cómo va el año en curso.
 */
export type WrappedKind = "year" | "anniversary" | "preview";

export type WrappedPeriod = {
  kind: WrappedKind;
  /** Primer día que entra ("YYYY-MM-DD"). */
  from: string;
  /** Último día que entra (incluido). */
  to: string;
  /** El año natural (2026…) o, en el del aniversario, el nº de año juntos. */
  year: number;
  /** Ya ha salido: es temporada de Wrapped (no un simple adelanto). */
  complete: boolean;
  /** "2026" o "aniversario-1": una por año, y el aviso se manda una vez. */
  edition: string;
};

/** Días que se enseña el Wrapped del año de pareja tras el aniversario. */
export const WRAPPED_SHOWCASE_DAYS = 7;

const later = (a: string, b: string) => (a > b ? a : b);

/**
 * Qué se resume hoy. El mismo calendario que wrapped_tick() en
 * supabase/migrations/20261010100000_wrapped.sql (el aviso):
 * - la semana del aniversario (6-12 de marzo, desde 2027): el año de pareja
 *   que acaba de terminar;
 * - en diciembre: el año hasta hoy; en enero: el año que acaba de terminar;
 * - el resto: el año en curso hasta hoy, como adelanto.
 * Nunca antes de que empezara todo (`since`).
 */
export function wrappedPeriod(today: string, since: string = TOGETHER_SINCE): WrappedPeriod {
  let k = 0;
  while (addMonths(since, 12 * (k + 1)) <= today) k++;
  const anniversary = addMonths(since, 12 * k);
  if (k >= 1 && daysBetween(anniversary, today) < WRAPPED_SHOWCASE_DAYS) {
    return {
      kind: "anniversary",
      from: addMonths(since, 12 * (k - 1)),
      to: addDays(anniversary, -1),
      year: k,
      complete: true,
      edition: `aniversario-${k}`,
    };
  }

  const calendarYear = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  if (month === 1) {
    const year = calendarYear - 1;
    return { kind: "year", from: later(`${year}-01-01`, since), to: `${year}-12-31`, year, complete: true, edition: `${year}` };
  }
  return {
    kind: month === 12 ? "year" : "preview",
    from: later(`${calendarYear}-01-01`, since),
    to: today,
    year: calendarYear,
    complete: month === 12,
    edition: `${calendarYear}`,
  };
}

const ORDINALS = ["primer", "segundo", "tercer", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno", "décimo"];

/** "vuestro primer año", "vuestro tercer año"… */
export function yearLabel(year: number): string {
  return `vuestro ${ORDINALS[year - 1] ?? `año nº ${year}`}${ORDINALS[year - 1] ? " año" : ""}`;
}

/** "Ratta Wrapped 2026" o "Ratta Wrapped · primer aniversario". */
export function wrappedTitle(period: Pick<WrappedPeriod, "kind" | "year">): string {
  if (period.kind === "anniversary") {
    return `Ratta Wrapped · ${ORDINALS[period.year - 1] ?? `${period.year}º`} aniversario`;
  }
  return `Ratta Wrapped ${period.year}`;
}
