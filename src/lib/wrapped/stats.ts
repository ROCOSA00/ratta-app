import { z } from "zod";
import { toDateKey } from "@/lib/calendar/date-utils";
import type { WrappedPeriod } from "./period";

/** Lo que se cuenta de cada uno (por id de persona). */
export type PerPerson = Record<string, number>;

/** Lo que sale de wrapped_chat_stats() (supabase/migrations/20261010100000_wrapped.sql). */
export type ChatStats = {
  messages: PerPerson;
  photos: PerPerson;
  /** Mensajes con un «te quiero», «te amo», «tqm»… */
  love: PerPerson;
  /** Mensajes con un «jajaja», «xD», 😂… */
  laughs: PerPerson;
  /** Mensajes de madrugada (de 0:00 a 5:59). */
  night: PerPerson;
  /** Mensajes por hora del día (0-23, hora de Madrid). */
  hours: number[];
  busiestDay: { day: string; count: number } | null;
  activeDays: number;
  /** Días seguidos escribiéndoos (la racha más larga). */
  streak: { days: number; since: string; until: string } | null;
  /** Palabras más usadas, tal cual (sin quitar las de relleno). */
  words: { w: string; c: number }[];
  emojis: { e: string; c: number }[];
  /** El primer mensaje del periodo (y su día, hora de Madrid). */
  first: { senderId: string; body: string; day: string } | null;
};

const count = z.coerce.number().int().nonnegative();
const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const chatRpcSchema = z.object({
  per_sender: z.array(
    z.object({ sender_id: z.string(), messages: count, photos: count, love: count, laughs: count, night: count }),
  ),
  hours: z.array(count).nullable(),
  busiest_day: z.object({ day: dayKey, count }).nullable(),
  active_days: count,
  streak: z.object({ days: count, since: dayKey, until: dayKey }).nullable(),
  words: z.array(z.object({ w: z.string(), c: count })),
  emojis: z.array(z.object({ e: z.string(), c: count })),
  first: z.object({ sender_id: z.string(), body: z.string(), at: z.string() }).nullable(),
});

export function emptyChatStats(ids: string[]): ChatStats {
  const zero = () => Object.fromEntries(ids.map((id) => [id, 0]));
  return {
    messages: zero(),
    photos: zero(),
    love: zero(),
    laughs: zero(),
    night: zero(),
    hours: Array.from({ length: 24 }, () => 0),
    busiestDay: null,
    activeDays: 0,
    streak: null,
    words: [],
    emojis: [],
    first: null,
  };
}

/** Lo que devuelve wrapped_chat_stats(), ya comprobado (o todo a cero si no cuadra). */
export function chatStatsFromRpc(raw: unknown, ids: string[]): ChatStats {
  const chat = emptyChatStats(ids);
  const parsed = chatRpcSchema.safeParse(raw);
  if (!parsed.success) return chat;
  const data = parsed.data;
  for (const row of data.per_sender) {
    chat.messages[row.sender_id] = row.messages;
    chat.photos[row.sender_id] = row.photos;
    chat.love[row.sender_id] = row.love;
    chat.laughs[row.sender_id] = row.laughs;
    chat.night[row.sender_id] = row.night;
  }
  if (data.hours?.length === 24) chat.hours = data.hours;
  chat.busiestDay = data.busiest_day;
  chat.activeDays = data.active_days;
  chat.streak = data.streak;
  chat.words = data.words;
  chat.emojis = data.emojis;
  const firstAt = data.first ? new Date(data.first.at) : null;
  chat.first =
    data.first && firstAt && !Number.isNaN(firstAt.getTime())
      ? { senderId: data.first.sender_id, body: data.first.body, day: toDateKey(firstAt) }
      : null;
  return chat;
}

export type PetStats = {
  name: string;
  emoji: string;
  bornOn: string;
  photoUrl: string | null;
  /** Fotos suyas subidas en el periodo. */
  photos: number;
  /** Cosas apuntadas (vacunas, primeras veces…). */
  events: number;
  /** Primer y último peso del periodo, en gramos. */
  firstGrams: number | null;
  lastGrams: number | null;
};

export type NailsStats = {
  userId: string;
  /** La racha más larga sin morderse. */
  best: number;
  cleanDays: number;
  totalBites: number;
  /** Mordiscos que apuntó la pareja (pillado/a). */
  reportedByPartner: number;
};

export type WrappedStats = {
  period: WrappedPeriod;
  /** Días del periodo, contando el primero y el último. */
  days: number;
  /** Días juntos desde el principio hasta el final del periodo. */
  daysTogether: number;
  chat: ChatStats;
  /** Veces que se usó cada emoji de reacción. */
  reactions: Record<string, number>;
  moments: PerPerson;
  /** Momentos subidos a tiempo (en los 10 minutos). */
  momentsOnTime: PerPerson;
  plans: number;
  loveDays: number;
  /** El mes con más planes ("YYYY-MM"). */
  busiestMonth: { month: string; count: number } | null;
  trips: { count: number; days: number; longest: { title: string; days: number } | null };
  memories: number;
  /** Todas las fotos: chat, momentos, recuerdos, planes, días y mascota. */
  photos: number;
  hearts: PerPerson;
  flappyBest: PerPerson;
  trono: PerPerson;
  wishesDone: number;
  capsulesOpened: number;
  /** Preguntas del día que respondisteis los dos. */
  questionsTogether: number;
  pet: PetStats | null;
  nails: NailsStats | null;
  /** Un recuerdo al azar del periodo, para la foto. */
  memoryPhoto: { url: string; caption: string | null } | null;
};

export const sum = (p: PerPerson) => Object.values(p).reduce((a, b) => a + b, 0);

/** Quién tiene más (o null si empatan o no hay nada). */
export function leader(p: PerPerson, ids: string[]): string | null {
  const [a, b] = ids;
  if (!a) return null;
  const va = p[a] ?? 0;
  if (!b) return va > 0 ? a : null;
  const vb = p[b] ?? 0;
  if (va === vb) return null;
  return va > vb ? a : b;
}

// ---------------------------------------------------------------------
// Palabras y emojis
// ---------------------------------------------------------------------

/** Palabras de relleno que no dicen nada de vosotros. */
const STOPWORDS = new Set(
  (
    "que por para con los las una uno unos unas del pero como más mas muy eso esto esta este estos estas está están " +
    "estoy estás estas estamos estaba estar tengo tienes tiene tenemos tener hay hoy ayer ser son soy eres somos era " +
    "fue sido sea hace hacer hago haces voy vas vamos van ver veo has han hemos había porque porq pq por que cuando " +
    "donde dónde qué cómo cuándo quién quien cual cuál todo toda todos todas nada algo ahora aquí ahí allí así bien " +
    "mal sí sii siii vale vaaale okay okey ok también tampoco luego después antes entonces pues bueno buena buenas " +
    "buenos les nos mis tus sus mio mía mío tuyo tuya ella ello ellos ellas usted solo sólo otra otro otros otras " +
    "mucho mucha muchos muchas poco poca algo alguien nadie cosa cosas día días vez veces sin sobre entre hasta desde " +
    "the and you are jeje jaja xdd xd tan igual mejor peor dice dijo digo decir sabes sabe sé creo crees puedo " +
    "puedes puede podemos quieres quiere queremos tienes ese esa esos esas aún aun ya the dos tres cada claro vas " +
    "están verdad jajaj jajaja"
  ).split(" "),
);

const LAUGH = /^((j+[aeiou]+)+j*|(h+[aeiou]+){2,}h*|x+d+|lo+l|ja)$/;

/** Las palabras que más os definen: sin las de relleno ni las risas. */
export function topWords(words: { w: string; c: number }[], limit = 5): { w: string; c: number }[] {
  return words.filter(({ w }) => w.length >= 3 && !STOPWORDS.has(w) && !LAUGH.test(w)).slice(0, limit);
}

/**
 * Con su forma de emoji: ❤ (texto) y ❤️ (emoji) son el mismo, pero la base
 * de datos los cuenta sin el selector de variante (U+FE0F).
 */
export function emojiForm(e: string): string {
  const code = e.codePointAt(0) ?? 0;
  return code >= 0x2600 && code <= 0x27bf && !e.includes("️") ? `${e}️` : e;
}

export function topEmojis(emojis: { e: string; c: number }[], limit = 5): { e: string; c: number }[] {
  return emojis.slice(0, limit).map(({ e, c }) => ({ e: emojiForm(e), c }));
}

// ---------------------------------------------------------------------
// Hora punta
// ---------------------------------------------------------------------

/** La hora con más mensajes (o null si no hay ninguno). */
export function peakHour(hours: number[]): number | null {
  let best: number | null = null;
  hours.forEach((c, h) => {
    if (c > 0 && (best === null || c > (hours[best] ?? 0))) best = h;
  });
  return best;
}

export function hourPersona(hour: number): { label: string; emoji: string } {
  if (hour < 6) return { label: "Búhos de madrugada", emoji: "🦉" };
  if (hour < 12) return { label: "Madrugadores", emoji: "☀️" };
  if (hour < 16) return { label: "De sobremesa", emoji: "🍝" };
  if (hour < 21) return { label: "De tarde larga", emoji: "🌇" };
  return { label: "De noche y manta", emoji: "🌙" };
}

// ---------------------------------------------------------------------
// Personalidad de pareja
// ---------------------------------------------------------------------

type Trait = "charla" | "noche" | "planes" | "ternura" | "risas" | "fotos";

const TRAITS: Record<Trait, { noun: string; adjective: string; emoji: string; color: string; description: string }> = {
  charla: {
    noun: "Charlatanes",
    adjective: "sin pausa",
    emoji: "💬",
    color: "#2f3bff",
    description: "Os lo contáis todo, todo el rato. Si existiera un récord de mensajes, sería vuestro.",
  },
  noche: {
    noun: "Búhos",
    adjective: "de medianoche",
    emoji: "🦉",
    color: "#3b0f6b",
    description: "Lo mejor pasa cuando el resto del mundo duerme: vuestras conversaciones no tienen hora.",
  },
  planes: {
    noun: "Aventureros",
    adjective: "de agenda llena",
    emoji: "🗺️",
    color: "#00a389",
    description: "Siempre hay algo en el calendario: planes, escapadas y días que no se olvidan.",
  },
  ternura: {
    noun: "Tortolitos",
    adjective: "empalagosos",
    emoji: "💞",
    color: "#ff3f8e",
    description: "Corazones, «te quiero» y cariño a todas horas. Dais diabetes (de la buena).",
  },
  risas: {
    noun: "Payasos",
    adjective: "de la risa floja",
    emoji: "😂",
    color: "#ff9f1c",
    description: "Con vosotros nunca hay un momento serio. Jajaja es vuestro idioma oficial.",
  },
  fotos: {
    noun: "Paparazzi",
    adjective: "de carrete infinito",
    emoji: "📸",
    color: "#7b2ff7",
    description: "Lo guardáis todo en fotos: vuestro año entero cabe en un carrete.",
  },
};

export type Personality = {
  name: string;
  emoji: string;
  description: string;
  /** Las dos que más destacan, de más a menos. */
  traits: string[];
  colors: [string, string];
};

/** Qué tipo de pareja sois, según lo que más hacéis (de 0 a 1 cada cosa). */
export function personality(stats: Pick<WrappedStats, "days" | "chat" | "plans" | "hearts" | "photos">): Personality {
  const days = Math.max(1, stats.days);
  const messages = sum(stats.chat.messages);
  const rate = (part: number) => (messages > 0 ? part / messages : 0);
  const scores: Record<Trait, number> = {
    charla: Math.min(1, messages / days / 120),
    noche: Math.min(1, rate(sum(stats.chat.night)) * 6),
    planes: Math.min(1, stats.plans / (days / 30) / 6),
    ternura: Math.min(1, rate(sum(stats.chat.love)) * 25 + sum(stats.hearts) / days / 400),
    risas: Math.min(1, rate(sum(stats.chat.laughs)) * 6),
    fotos: Math.min(1, stats.photos / days / 1.5),
  };
  const ranked = (Object.keys(scores) as Trait[])
    .filter((t) => scores[t] > 0)
    .sort((a, b) => scores[b] - scores[a]);
  const [first = "ternura", second] = ranked;
  const top = TRAITS[first];
  const other = second ? TRAITS[second] : null;
  return {
    name: `Los ${top.noun} ${other ? other.adjective : "en construcción"}`,
    emoji: top.emoji,
    description: top.description,
    traits: [first, ...(second ? [second] : [])].map((t) => `${TRAITS[t].emoji} ${t[0]!.toUpperCase()}${t.slice(1)}`),
    colors: [top.color, other?.color ?? "#ff3f8e"],
  };
}
