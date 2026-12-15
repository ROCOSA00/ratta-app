import { TOGETHER_SINCE } from "@/lib/couple";
import { REACTION_EMOJIS } from "@/lib/chat/types";
import { wholeMonths } from "@/lib/pets/age";
import { formatWeight } from "@/lib/pets/config";
import { wrappedTitle, yearLabel } from "./period";
import {
  hourPersona,
  leader,
  peakHour,
  personality,
  sum,
  topEmojis,
  topWords,
  type PerPerson,
  type WrappedStats,
} from "./stats";

export type { WrappedStats } from "./stats";

/** El dibujo de fondo de cada pantalla. */
export type Motif = "blobs" | "stars" | "rings" | "stripes" | "hearts" | "grid" | "burst";

export type Theme = {
  /** Fondo (degradado de bg a bg2). */
  bg: string;
  bg2: string;
  /** Color del texto. */
  fg: string;
  /** Color que destaca (números, barras…). */
  accent: string;
  motif: Motif;
};

export const THEMES = {
  night: { bg: "#140a2e", bg2: "#3b0f6b", fg: "#ffffff", accent: "#ff4fa3", motif: "stars" },
  lime: { bg: "#c6f432", bg2: "#8fd400", fg: "#10210a", accent: "#2f3bff", motif: "blobs" },
  coral: { bg: "#ff5a4e", bg2: "#ff9a3c", fg: "#ffffff", accent: "#2a0a3d", motif: "rings" },
  pink: { bg: "#ff3f8e", bg2: "#ff8fc1", fg: "#ffffff", accent: "#ffe34d", motif: "hearts" },
  blue: { bg: "#2f3bff", bg2: "#00b3ff", fg: "#ffffff", accent: "#c6f432", motif: "grid" },
  cream: { bg: "#fff1db", bg2: "#ffd9b0", fg: "#2a0a3d", accent: "#ff3f8e", motif: "stripes" },
  teal: { bg: "#004d4a", bg2: "#00a389", fg: "#eafff6", accent: "#ffd23f", motif: "blobs" },
  purple: { bg: "#7b2ff7", bg2: "#f107a3", fg: "#ffffff", accent: "#fff36b", motif: "burst" },
  black: { bg: "#0b0b0f", bg2: "#1f1f2b", fg: "#ffffff", accent: "#1ed760", motif: "rings" },
  sun: { bg: "#ffd23f", bg2: "#ff9f1c", fg: "#2a0a3d", accent: "#e1225e", motif: "stripes" },
} satisfies Record<string, Theme>;

export type Row = { name: string; value: number };

type SlideBody =
  /** La portada, con el botón de empezar. */
  | { kind: "intro"; title: string; subtitle: string; couple: string }
  /** Un número enorme. */
  | { kind: "big"; emoji: string; kicker: string; value: number; unit: string; lines: string[] }
  /** Uno contra otro, con barras. */
  | { kind: "versus"; emoji: string; kicker: string; title: string; rows: Row[]; footer: string }
  /** «¿Quién crees que…?»: se elige y luego se desvela. */
  | {
      kind: "quiz";
      emoji: string;
      question: string;
      options: { id: string; name: string }[];
      answerId: string;
      reveal: string;
      rows: Row[];
      footer: string;
    }
  /** Un top (palabras, emojis). */
  | { kind: "top"; emoji: string; kicker: string; title: string; items: { label: string; value: number }[]; big: boolean; footer: string }
  /** Mensajes por hora del día. */
  | { kind: "hours"; kicker: string; title: string; hours: number[]; peak: number; footer: string }
  /** Una frase entre comillas. */
  | { kind: "quote"; kicker: string; quote: string; author: string; footer: string }
  /** Una foto tipo polaroid. */
  | { kind: "photo"; emoji: string; kicker: string; title: string; url: string | null; caption: string | null; lines: string[] }
  /** Los Premios Ratta. */
  | { kind: "awards"; title: string; awards: { emoji: string; title: string; winner: string }[]; score: Row[]; footer: string }
  /** Vuestra personalidad de pareja. */
  | { kind: "personality"; kicker: string; name: string; emoji: string; description: string; traits: string[]; colors: [string, string] }
  /** El resumen final, para compartir. */
  | {
      kind: "summary";
      title: string;
      couple: string;
      stats: { label: string; value: string }[];
      words: string[];
      emojis: string[];
      personality: string;
      closing: string;
    };

export type Slide = SlideBody & { id: string; theme: Theme };

const fmt = new Intl.NumberFormat("es-ES");
const n = (value: number) => fmt.format(value);
const plural = (count: number, one: string, many: string) => `${n(count)} ${count === 1 ? one : many}`;

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** "6 de marzo". */
export function longDay(key: string): string {
  const month = MONTHS[Number(key.slice(5, 7)) - 1] ?? "";
  return `${Number(key.slice(8, 10))} de ${month}`;
}

function rows(p: PerPerson, ids: string[], names: Record<string, string>): Row[] {
  return ids.map((id) => ({ name: names[id] ?? "?", value: p[id] ?? 0 }));
}

/**
 * Las pantallas del Wrapped, en orden. Las que no tienen datos (por
 * ejemplo, si no habéis jugado al Flappy) no salen.
 */
export function buildSlides(stats: WrappedStats, ids: string[], names: Record<string, string>): Slide[] {
  const { period, chat } = stats;
  const name = (id: string | null) => (id ? (names[id] ?? "Tu pareja") : null);
  const couple = ids.map((id) => names[id] ?? "?").join(" & ");
  const slides: Slide[] = [];
  const add = (id: string, theme: Theme, body: SlideBody) => slides.push({ id, theme, ...body } as Slide);
  const anniversary = period.kind === "anniversary";
  const thisYear = anniversary ? "este año juntos" : `en ${period.year}`;

  // --- Portada ---
  add("intro", THEMES.night, {
    kind: "intro",
    title: wrappedTitle(period),
    subtitle: anniversary
      ? `¡Feliz aniversario! Así fue ${yearLabel(period.year)} juntos`
      : period.complete
        ? `Vuestro ${period.year}, juntos`
        : `Así va vuestro ${period.year} (de momento)`,
    couple,
  });

  // --- Días ---
  const startedThisPeriod = period.from === TOGETHER_SINCE;
  add("days", THEMES.pink, {
    kind: "big",
    emoji: "💞",
    kicker: anniversary ? "Este año habéis pasado" : `${period.year} os ha dado`,
    value: stats.days,
    unit: stats.days === 1 ? "día juntos" : "días juntos",
    lines: [
      `${n(stats.days * 24)} horas · ${n(stats.days * 24 * 60)} minutos`,
      startedThisPeriod
        ? `Todo empezó el ${longDay(TOGETHER_SINCE)} 💘`
        : `${n(stats.daysTogether)} días desde que empezó todo`,
    ],
  });

  // --- Chat ---
  const totalMessages = sum(chat.messages);
  if (totalMessages > 0) {
    const chatPhotos = sum(chat.photos);
    add("messages", THEMES.blue, {
      kind: "big",
      emoji: "💬",
      kicker: `Os habéis escrito ${thisYear}`,
      value: totalMessages,
      unit: totalMessages === 1 ? "mensaje" : "mensajes",
      lines: [
        `Eso son ${n(Math.round(totalMessages / Math.max(1, stats.days)))} al día de media`,
        chatPhotos > 0 ? `…y ${plural(chatPhotos, "foto", "fotos")} por el chat 📷` : "",
      ].filter(Boolean),
    });

    const chatty = leader(chat.messages, ids);
    if (chatty && ids.length === 2) {
      add("quiz-messages", THEMES.lime, {
        kind: "quiz",
        emoji: "🗣️",
        question: "¿Quién crees que ha escrito más?",
        options: ids.map((id) => ({ id, name: names[id] ?? "?" })),
        answerId: chatty,
        reveal: `¡${name(chatty)}!`,
        rows: rows(chat.messages, ids, names),
        footer: "La lengua más rápida de la casa 🏎️",
      });
    }
  }

  if (chat.streak && chat.streak.days >= 2) {
    add("streak", THEMES.coral, {
      kind: "big",
      emoji: "🔥",
      kicker: "Vuestra racha más larga",
      value: chat.streak.days,
      unit: "días seguidos escribiéndoos",
      lines: [
        `Del ${longDay(chat.streak.since)} al ${longDay(chat.streak.until)}`,
        chat.busiestDay
          ? `Vuestro día más intenso: el ${longDay(chat.busiestDay.day)}, con ${plural(chat.busiestDay.count, "mensaje", "mensajes")} 🤯`
          : "",
      ].filter(Boolean),
    });
  }

  const peak = peakHour(chat.hours);
  if (peak !== null) {
    const persona = hourPersona(peak);
    add("hours", THEMES.night, {
      kind: "hours",
      kicker: "Vuestra hora punta",
      title: `A las ${peak}:00`,
      hours: chat.hours,
      peak,
      footer: `Sois de los ${persona.label.toLowerCase()} ${persona.emoji}`,
    });
  }

  const words = topWords(chat.words);
  if (words.length >= 3) {
    add("words", THEMES.cream, {
      kind: "top",
      emoji: "🔤",
      kicker: "Vuestras palabras del año",
      title: `«${words[0]!.w}»`,
      items: words.map(({ w, c }) => ({ label: w, value: c })),
      big: false,
      footer: "Lo que más os habéis dicho (sin contar los jajaja)",
    });
  }

  const emojis = topEmojis(chat.emojis);
  if (emojis.length >= 1) {
    add("emojis", THEMES.purple, {
      kind: "top",
      emoji: emojis[0]!.e,
      kicker: "Vuestro emoji del año",
      title: emojis[0]!.e,
      items: emojis.map(({ e, c }) => ({ label: e, value: c })),
      big: true,
      footer: `${plural(emojis[0]!.c, "vez", "veces")}. Lo dice todo, ¿no?`,
    });
  }

  const totalLove = sum(chat.love);
  if (totalLove > 0) {
    const lover = leader(chat.love, ids);
    if (lover && ids.length === 2) {
      add("quiz-love", THEMES.pink, {
        kind: "quiz",
        emoji: "💘",
        question: "¿Quién ha dicho más «te quiero»?",
        options: ids.map((id) => ({ id, name: names[id] ?? "?" })),
        answerId: lover,
        reveal: `¡${name(lover)}!`,
        rows: rows(chat.love, ids, names),
        footer: `${n(totalLove)} «te quiero» entre los dos 🥹`,
      });
    } else {
      add("love", THEMES.pink, {
        kind: "big",
        emoji: "💘",
        kicker: "Os habéis dicho «te quiero»",
        value: totalLove,
        unit: totalLove === 1 ? "vez" : "veces",
        lines: ["¡Y exactamente las mismas cada uno! 🤝"],
      });
    }
  }

  const totalLaughs = sum(chat.laughs);
  if (totalLaughs > 0) {
    const laugher = leader(chat.laughs, ids);
    add("laughs", THEMES.sun, {
      kind: "versus",
      emoji: "😂",
      kicker: `Os habéis reído por escrito ${plural(totalLaughs, "vez", "veces")}`,
      title: "Jajajajaja",
      rows: rows(chat.laughs, ids, names),
      footer: laugher ? `${name(laugher)} tiene la risa más floja 🤭` : "¡Os reís exactamente igual! 🤭",
    });
  }

  if (chat.first && chat.first.body.trim()) {
    add("first", THEMES.teal, {
      kind: "quote",
      kicker: anniversary ? "Vuestro año empezó con…" : `Vuestro ${period.year} empezó con…`,
      quote: chat.first.body,
      author: `${name(chat.first.senderId) ?? "Alguien"}, ${longDay(chat.first.day)}`,
      footer: "El primer mensaje de todos 💌",
    });
  }

  const [topReaction, topReactionCount] = Object.entries(stats.reactions)
    .filter(([emoji]) => (REACTION_EMOJIS as readonly string[]).includes(emoji))
    .sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  if (topReactionCount > 0) {
    add("reaction", THEMES.coral, {
      kind: "big",
      emoji: topReaction,
      kicker: "Vuestra reacción favorita",
      value: topReactionCount,
      unit: topReactionCount === 1 ? "vez" : "veces",
      lines: [`Habéis reaccionado con ${topReaction} más que con nada`],
    });
  }

  // --- Momentos Ratta ---
  const totalMoments = sum(stats.moments);
  if (totalMoments > 0) {
    const pct = (id: string) => {
      const total = stats.moments[id] ?? 0;
      return total > 0 ? Math.round(((stats.momentsOnTime[id] ?? 0) / total) * 100) : 0;
    };
    const punctual = leader(Object.fromEntries(ids.map((id) => [id, pct(id)])), ids);
    add("moments", THEMES.blue, {
      kind: "versus",
      emoji: "📸",
      kicker: plural(totalMoments, "Momento Ratta", "Momentos Ratta"),
      title: "¿Quién llega a tiempo?",
      rows: ids.map((id) => ({ name: names[id] ?? "?", value: pct(id) })),
      footer: punctual
        ? `${name(punctual)} sube la foto a tiempo el ${pct(punctual)} % de las veces ⏱️`
        : "¡Igual de puntuales los dos! ⏱️",
    });
  }

  // --- Planes y viajes ---
  if (stats.plans > 0) {
    add("plans", THEMES.lime, {
      kind: "big",
      emoji: "📅",
      kicker: "Habéis tenido",
      value: stats.plans,
      unit: stats.plans === 1 ? "plan juntos" : "planes juntos",
      lines: [
        stats.busiestMonth && stats.busiestMonth.count > 1
          ? `El mes más movido: ${MONTHS[Number(stats.busiestMonth.month.slice(5, 7)) - 1]}, con ${n(stats.busiestMonth.count)} planes 🗓️`
          : "",
        stats.loveDays > 0
          ? `…y ${plural(stats.loveDays, "día 6", "días 6")} con el amor de vuestra vida 💞`
          : "",
        stats.wishesDone > 0 ? `Cumplisteis ${plural(stats.wishesDone, "deseo", "deseos")} de la lista ✨` : "",
      ].filter(Boolean),
    });
  }

  if (stats.trips.count > 0) {
    add("trips", THEMES.teal, {
      kind: "big",
      emoji: "🧳",
      kicker: `${plural(stats.trips.count, "escapada", "escapadas")} y`,
      value: stats.trips.days,
      unit: stats.trips.days === 1 ? "día de viaje" : "días de viaje",
      lines: [
        stats.trips.longest
          ? `La más larga: «${stats.trips.longest.title}», ${plural(stats.trips.longest.days, "día", "días")} ✈️`
          : "",
      ].filter(Boolean),
    });
  }

  // --- Fotos ---
  if (stats.photos > 0) {
    add("photos", THEMES.purple, {
      kind: "photo",
      emoji: "📷",
      kicker: "Vuestro carrete",
      title: plural(stats.photos, "foto", "fotos"),
      url: stats.memoryPhoto?.url ?? null,
      caption: stats.memoryPhoto?.caption ?? null,
      lines: [
        stats.memories > 0 ? `${plural(stats.memories, "recuerdo guardado", "recuerdos guardados")} 🖼️` : "",
        stats.capsulesOpened > 0
          ? `y ${plural(stats.capsulesOpened, "carta abierta", "cartas abiertas")} de la cápsula del tiempo 💌`
          : "",
      ].filter(Boolean),
    });
  }

  // --- Kofi ---
  if (stats.pet) {
    const pet = stats.pet;
    const months = wholeMonths(pet.bornOn, period.to);
    add("pet", THEMES.sun, {
      kind: "photo",
      emoji: pet.emoji,
      kicker: `El año de ${pet.name}`,
      title: `${pet.name} ${pet.emoji}`,
      url: pet.photoUrl,
      caption: null,
      lines: [
        months >= 1 ? `Ya tiene ${plural(months, "mes", "meses")} de bolita hermosa` : "El nuevo miembro de la familia 🏡",
        pet.firstGrams && pet.lastGrams && pet.lastGrams > pet.firstGrams
          ? `De ${formatWeight(pet.firstGrams)} a ${formatWeight(pet.lastGrams)}: ¡cómo ha crecido! 📈`
          : "",
        pet.photos > 0 ? `${plural(pet.photos, "foto suya", "fotos suyas")} (y las que faltan) 📸` : "",
      ].filter(Boolean),
    });
  }

  // --- Corazones ---
  const totalHearts = sum(stats.hearts);
  if (totalHearts > 0) {
    const lover = leader(stats.hearts, ids);
    add("hearts", THEMES.pink, {
      kind: "versus",
      emoji: "❤️",
      kicker: `Os habéis enviado ${plural(totalHearts, "corazón", "corazones")}`,
      title: "Lluvia de amor",
      rows: rows(stats.hearts, ids, names),
      footer: lover ? `${name(lover)} tiene el corazón más grande 🥰` : "¡Empate de amor! 🥰",
    });
  }

  // --- Uñas ---
  if (stats.nails && stats.nails.best > 0) {
    const nails = stats.nails;
    add("nails", THEMES.cream, {
      kind: "big",
      emoji: "💅",
      kicker: `La mejor racha de ${name(nails.userId)} sin morderse las uñas`,
      value: nails.best,
      unit: nails.best === 1 ? "día" : "días",
      lines: [
        `${plural(nails.cleanDays, "día limpio", "días limpios")} en total`,
        nails.reportedByPartner > 0
          ? `…aunque hubo ${plural(nails.reportedByPartner, "chivatazo", "chivatazos")} 👀`
          : "¡Y sin un solo chivatazo! 😇",
      ],
    });
  }

  // --- Preguntas ---
  if (stats.questionsTogether > 0) {
    add("questions", THEMES.blue, {
      kind: "big",
      emoji: "❓",
      kicker: "Habéis respondido juntos",
      value: stats.questionsTogether,
      unit: stats.questionsTogether === 1 ? "pregunta del día" : "preguntas del día",
      lines: ["Cada día os conocéis un poquito más 🫶"],
    });
  }

  // --- El Trono ---
  const totalTrono = sum(stats.trono);
  if (totalTrono > 0) {
    const king = leader(stats.trono, ids);
    add("trono", THEMES.sun, {
      kind: "versus",
      emoji: "👑",
      kicker: `${plural(totalTrono, "visita", "visitas")} al Trono 💩`,
      title: "El Trono",
      rows: rows(stats.trono, ids, names),
      footer: king ? `${name(king)} reina en el Trono 👑` : "El Trono es compartido 👑",
    });
  }

  // --- Flappy ---
  if (sum(stats.flappyBest) > 0) {
    const champ = leader(stats.flappyBest, ids);
    add("flappy", THEMES.lime, {
      kind: "versus",
      emoji: "🐀",
      kicker: `Récord del año: ${n(Math.max(...Object.values(stats.flappyBest)))} puntos`,
      title: "Flappy Rata",
      rows: rows(stats.flappyBest, ids, names),
      footer: champ ? `${name(champ)} manda en el Flappy 🏆` : "¡Empatados en lo más alto! 🏆",
    });
  }

  // --- Premios ---
  const awards = buildAwards(stats, ids);
  if (awards.length >= 2) {
    const wins = ids.map((id) => ({ name: names[id] ?? "?", value: awards.filter((a) => a.winnerId === id).length }));
    const [a, b] = wins;
    add("awards", THEMES.black, {
      kind: "awards",
      title: `Premios Ratta ${anniversary ? "" : period.year}`.trim(),
      awards: awards.map(({ emoji, title, winnerId }) => ({ emoji, title, winner: names[winnerId] ?? "?" })),
      score: wins,
      footer:
        a && b && a.value !== b.value
          ? `${a.value > b.value ? a.name : b.name} se lleva más premios: ${Math.max(a.value, b.value)}\u2011${Math.min(a.value, b.value)} 🏆`
          : "¡Empate técnico! Sois tal para cual 🏆",
    });
  }

  // --- Personalidad ---
  const persona = personality(stats);
  add("personality", THEMES.night, {
    kind: "personality",
    kicker: "Vuestra personalidad de pareja",
    name: persona.name,
    emoji: persona.emoji,
    description: persona.description,
    traits: persona.traits,
    colors: persona.colors,
  });

  // --- Resumen ---
  const summary: { label: string; value: string }[] = [
    { label: "Días juntos", value: n(stats.days) },
    ...(totalMessages > 0 ? [{ label: "Mensajes", value: n(totalMessages) }] : []),
    ...(totalLove > 0 ? [{ label: "Te quiero", value: n(totalLove) }] : []),
    ...(stats.plans > 0 ? [{ label: "Planes", value: n(stats.plans) }] : []),
    ...(stats.photos > 0 ? [{ label: "Fotos", value: n(stats.photos) }] : []),
    ...(totalHearts > 0 ? [{ label: "Corazones", value: n(totalHearts) }] : []),
  ].slice(0, 4);
  add("summary", THEMES.black, {
    kind: "summary",
    title: wrappedTitle(period),
    couple,
    stats: summary,
    words: words.slice(0, 3).map(({ w }) => w),
    emojis: emojis.slice(0, 3).map(({ e }) => e),
    personality: `${persona.emoji} ${persona.name}`,
    closing: anniversary ? `Gracias por ${yearLabel(period.year)}. Por muchos más 🐀💞🐀` : "Por muchos años más juntos 🐀💞🐀",
  });

  return slides;
}

type Award = { emoji: string; title: string; winnerId: string };

/** Un premio por cada cosa en la que uno gana al otro (sin empates). */
export function buildAwards(stats: WrappedStats, ids: string[]): Award[] {
  if (ids.length !== 2) return [];
  const pct = (id: string) => {
    const total = stats.moments[id] ?? 0;
    return total > 0 ? (stats.momentsOnTime[id] ?? 0) / total : 0;
  };
  const candidates: [string, string, PerPerson][] = [
    ["🗣️", "Lengua más rápida", stats.chat.messages],
    ["💘", "Más «te quiero»", stats.chat.love],
    ["😂", "Risa más floja", stats.chat.laughs],
    ["🦉", "Búho nocturno", stats.chat.night],
    ["📷", "Paparazzi del chat", stats.chat.photos],
    ["⏱️", "Puntualidad Ratta", Object.fromEntries(ids.map((id) => [id, pct(id)]))],
    ["❤️", "Corazón más grande", stats.hearts],
    ["👑", "Majestad del Trono", stats.trono],
    ["🐀", "Récord del Flappy", stats.flappyBest],
  ];
  return candidates.flatMap(([emoji, title, values]) => {
    const winnerId = leader(values, ids);
    return winnerId ? [{ emoji, title, winnerId }] : [];
  });
}
