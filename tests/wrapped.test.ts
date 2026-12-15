import { describe, expect, it } from "vitest";
import { wrappedPeriod, wrappedTitle, yearLabel } from "@/lib/wrapped/period";
import { buildAwards, buildSlides, longDay, type Slide } from "@/lib/wrapped/slides";
import {
  chatStatsFromRpc,
  emojiForm,
  emptyChatStats,
  hourPersona,
  peakHour,
  personality,
  topEmojis,
  topWords,
  type WrappedStats,
} from "@/lib/wrapped/stats";

describe("Ratta Wrapped: cuándo sale", () => {
  it("en diciembre, el año hasta hoy (desde que empezó todo)", () => {
    expect(wrappedPeriod("2026-12-15")).toEqual({
      kind: "year",
      from: "2026-03-06",
      to: "2026-12-15",
      year: 2026,
      complete: true,
      edition: "2026",
    });
    expect(wrappedPeriod("2027-12-01")).toMatchObject({ kind: "year", from: "2027-01-01", to: "2027-12-01", edition: "2027" });
  });

  it("en enero, el año que acaba de terminar entero", () => {
    expect(wrappedPeriod("2027-01-20")).toEqual({
      kind: "year",
      from: "2026-03-06",
      to: "2026-12-31",
      year: 2026,
      complete: true,
      edition: "2026",
    });
  });

  it("el resto del año, un adelanto del año en curso", () => {
    expect(wrappedPeriod("2026-10-01")).toEqual({
      kind: "preview",
      from: "2026-03-06",
      to: "2026-10-01",
      year: 2026,
      complete: false,
      edition: "2026",
    });
    expect(wrappedPeriod("2027-02-14")).toMatchObject({ kind: "preview", from: "2027-01-01", complete: false });
  });

  it("la semana del aniversario, el año de pareja que acaba de terminar", () => {
    const first = {
      kind: "anniversary",
      from: "2026-03-06",
      to: "2027-03-05",
      year: 1,
      complete: true,
      edition: "aniversario-1",
    };
    expect(wrappedPeriod("2027-03-06")).toEqual(first);
    expect(wrappedPeriod("2027-03-12")).toEqual(first);
    expect(wrappedPeriod("2027-03-13")).toMatchObject({ kind: "preview", from: "2027-01-01" });
    expect(wrappedPeriod("2028-03-06")).toMatchObject({ kind: "anniversary", year: 2, edition: "aniversario-2" });
  });

  it("nombres y títulos", () => {
    expect(yearLabel(1)).toBe("vuestro primer año");
    expect(yearLabel(3)).toBe("vuestro tercer año");
    expect(yearLabel(11)).toBe("vuestro año nº 11");
    expect(wrappedTitle({ kind: "year", year: 2026 })).toBe("Ratta Wrapped 2026");
    expect(wrappedTitle({ kind: "anniversary", year: 1 })).toBe("Ratta Wrapped · primer aniversario");
    expect(longDay("2026-03-06")).toBe("6 de marzo");
  });
});

describe("Ratta Wrapped: el chat", () => {
  const ids = ["r", "g"];

  it("lee lo que devuelve la base de datos", () => {
    const chat = chatStatsFromRpc(
      {
        per_sender: [
          { sender_id: "g", messages: 4, photos: 0, love: 2, laughs: 1, night: 1 },
          { sender_id: "r", messages: 2, photos: 1, love: 1, laughs: 0, night: 1 },
        ],
        hours: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 0, 0],
        busiest_day: { day: "2026-10-03", count: 2 },
        active_days: 4,
        streak: { days: 3, since: "2026-10-01", until: "2026-10-03" },
        words: [{ w: "cena", c: 3 }],
        emojis: [{ e: "❤", c: 2 }],
        // 23:30 en UTC ya es el día siguiente en Madrid.
        first: { sender_id: "g", body: "Hola rata 🐀", at: "2026-10-01T23:30:00+00:00" },
      },
      ids,
    );
    expect(chat.messages).toEqual({ r: 2, g: 4 });
    expect(chat.love).toEqual({ r: 1, g: 2 });
    expect(chat.photos).toEqual({ r: 1, g: 0 });
    expect(chat.streak).toEqual({ days: 3, since: "2026-10-01", until: "2026-10-03" });
    expect(chat.first).toEqual({ senderId: "g", body: "Hola rata 🐀", day: "2026-10-02" });
  });

  it("si la respuesta no cuadra (o no hay), todo a cero", () => {
    expect(chatStatsFromRpc(null, ids)).toEqual(emptyChatStats(ids));
    expect(chatStatsFromRpc({ per_sender: "no" }, ids).messages).toEqual({ r: 0, g: 0 });
  });

  it("las palabras del año, sin relleno ni risas", () => {
    const words = [
      { w: "que", c: 900 },
      { w: "jajajaja", c: 500 },
      { w: "amor", c: 300 },
      { w: "jeje", c: 250 },
      { w: "xddd", c: 200 },
      { w: "kofi", c: 150 },
      { w: "para", c: 120 },
      { w: "cena", c: 100 },
      { w: "jamón", c: 90 },
      { w: "gordi", c: 80 },
      { w: "hola", c: 70 },
    ];
    expect(topWords(words).map((w) => w.w)).toEqual(["amor", "kofi", "cena", "jamón", "gordi"]);
  });

  it("los emojis, con su forma de emoji", () => {
    expect(emojiForm("❤")).toBe("❤️");
    expect(emojiForm("❤️")).toBe("❤️");
    expect(emojiForm("🐀")).toBe("🐀");
    expect(topEmojis([{ e: "❤", c: 9 }, { e: "😂", c: 3 }])).toEqual([
      { e: "❤️", c: 9 },
      { e: "😂", c: 3 },
    ]);
  });

  it("la hora punta", () => {
    const hours = Array.from({ length: 24 }, () => 0);
    expect(peakHour(hours)).toBeNull();
    hours[23] = 40;
    hours[1] = 40;
    hours[14] = 10;
    expect(peakHour(hours)).toBe(1);
    expect(hourPersona(1).label).toBe("Búhos de madrugada");
    expect(hourPersona(23).emoji).toBe("🌙");
  });
});

const ids = ["r", "g"];
const names = { r: "Rokito", g: "Giselz" };

function baseStats(): WrappedStats {
  return {
    period: wrappedPeriod("2026-12-15"),
    days: 285,
    daysTogether: 285,
    chat: emptyChatStats(ids),
    reactions: {},
    moments: { r: 0, g: 0 },
    momentsOnTime: { r: 0, g: 0 },
    plans: 0,
    loveDays: 0,
    busiestMonth: null,
    trips: { count: 0, days: 0, longest: null },
    memories: 0,
    photos: 0,
    hearts: { r: 0, g: 0 },
    flappyBest: { r: 0, g: 0 },
    trono: { r: 0, g: 0 },
    wishesDone: 0,
    capsulesOpened: 0,
    questionsTogether: 0,
    pet: null,
    nails: null,
    memoryPhoto: null,
  };
}

function fullStats(): WrappedStats {
  const stats = baseStats();
  stats.chat = {
    ...stats.chat,
    messages: { r: 12000, g: 15000 },
    photos: { r: 300, g: 200 },
    love: { r: 410, g: 380 },
    laughs: { r: 900, g: 2000 },
    night: { r: 500, g: 200 },
    hours: Array.from({ length: 24 }, (_, h) => (h === 23 ? 3000 : 100)),
    busiestDay: { day: "2026-08-15", count: 640 },
    activeDays: 280,
    streak: { days: 120, since: "2026-06-01", until: "2026-09-28" },
    words: [
      { w: "que", c: 9000 },
      { w: "amor", c: 800 },
      { w: "kofi", c: 600 },
      { w: "jajaja", c: 500 },
      { w: "gordi", c: 400 },
      { w: "cena", c: 300 },
    ],
    emojis: [
      { e: "❤", c: 700 },
      { e: "😂", c: 600 },
      { e: "🐀", c: 500 },
    ],
    first: { senderId: "g", body: "¿Cenamos el viernes?", day: "2026-03-06" },
  };
  stats.reactions = { "❤️": 120, "😂": 300, "💩": 999 };
  stats.moments = { r: 100, g: 90 };
  stats.momentsOnTime = { r: 50, g: 81 };
  stats.plans = 40;
  stats.loveDays = 9;
  stats.busiestMonth = { month: "2026-08", count: 9 };
  stats.trips = { count: 2, days: 9, longest: { title: "Roma", days: 5 } };
  stats.memories = 25;
  stats.photos = 1200;
  stats.memoryPhoto = { url: "https://x/y.jpg", caption: "Playa" };
  stats.hearts = { r: 5000, g: 5000 };
  stats.flappyBest = { r: 31, g: 12 };
  stats.trono = { r: 200, g: 150 };
  stats.wishesDone = 3;
  stats.capsulesOpened = 1;
  stats.questionsTogether = 150;
  stats.pet = {
    name: "Kofi",
    emoji: "🐱",
    bornOn: "2026-08-15",
    photoUrl: "https://x/kofi.jpg",
    photos: 30,
    events: 2,
    firstGrams: 900,
    lastGrams: 2300,
  };
  stats.nails = { userId: "r", best: 40, cleanDays: 60, totalBites: 5, reportedByPartner: 2 };
  return stats;
}

const byId = (slides: Slide[]) => Object.fromEntries(slides.map((s) => [s.id, s]));

describe("Ratta Wrapped: las pantallas", () => {
  it("sin datos: portada, días, personalidad y resumen", () => {
    const slides = buildSlides(baseStats(), ids, names);
    expect(slides.map((s) => s.id)).toEqual(["intro", "days", "personality", "summary"]);
    expect(slides[0]).toMatchObject({ kind: "intro", title: "Ratta Wrapped 2026", couple: "Rokito & Giselz" });
    expect(slides[1]).toMatchObject({
      kind: "big",
      value: 285,
      unit: "días juntos",
      lines: ["6840 horas · 410.400 minutos", "Todo empezó el 6 de marzo 💘"],
    });
  });

  it("con datos: todas, en orden", () => {
    const slides = buildSlides(fullStats(), ids, names);
    expect(slides.map((s) => s.id)).toEqual([
      "intro",
      "days",
      "messages",
      "quiz-messages",
      "streak",
      "hours",
      "words",
      "emojis",
      "quiz-love",
      "laughs",
      "first",
      "reaction",
      "moments",
      "plans",
      "trips",
      "photos",
      "pet",
      "hearts",
      "nails",
      "questions",
      "trono",
      "flappy",
      "awards",
      "personality",
      "summary",
    ]);
    const by = byId(slides);
    expect(by["quiz-messages"]).toMatchObject({ kind: "quiz", answerId: "g", reveal: "¡Giselz!" });
    expect(by["quiz-love"]).toMatchObject({ answerId: "r", footer: "790 «te quiero» entre los dos 🥹" });
    expect(by.hours).toMatchObject({ title: "A las 23:00", footer: "Sois de los de noche y manta 🌙" });
    expect(by.words).toMatchObject({ title: "«amor»" });
    expect(by.emojis).toMatchObject({ title: "❤️" });
    expect(by.first).toMatchObject({ quote: "¿Cenamos el viernes?", author: "Giselz, 6 de marzo" });
    expect(by.reaction).toMatchObject({ emoji: "😂", value: 300 });
    expect(by.moments).toMatchObject({ footer: "Giselz sube la foto a tiempo el 90 % de las veces ⏱️" });
    expect(by.plans).toMatchObject({
      lines: [
        "El mes más movido: agosto, con 9 planes 🗓️",
        "…y 9 días 6 con el amor de vuestra vida 💞",
        "Cumplisteis 3 deseos de la lista ✨",
      ],
    });
    expect(by.trips).toMatchObject({ value: 9, lines: ["La más larga: «Roma», 5 días ✈️"] });
    expect(by.pet).toMatchObject({
      kind: "photo",
      url: "https://x/kofi.jpg",
      lines: ["Ya tiene 4 meses de bolita hermosa", "De 900 g a 2,3 kg: ¡cómo ha crecido! 📈", "30 fotos suyas (y las que faltan) 📸"],
    });
    expect(by.hearts).toMatchObject({ footer: "¡Empate de amor! 🥰" });
    expect(by.nails).toMatchObject({ value: 40, lines: ["60 días limpios en total", "…aunque hubo 2 chivatazos 👀"] });
    expect(by.summary).toMatchObject({
      kind: "summary",
      words: ["amor", "kofi", "gordi"],
      emojis: ["❤️", "😂", "🐀"],
      stats: [
        { label: "Días juntos", value: "285" },
        { label: "Mensajes", value: "27.000" },
        { label: "Te quiero", value: "790" },
        { label: "Planes", value: "40" },
      ],
    });
  });

  it("sin quiz si empatan", () => {
    const stats = fullStats();
    stats.chat.messages = { r: 10, g: 10 };
    stats.chat.love = { r: 3, g: 3 };
    const by = byId(buildSlides(stats, ids, names));
    expect(by["quiz-messages"]).toBeUndefined();
    expect(by["quiz-love"]).toBeUndefined();
    expect(by.love).toMatchObject({ kind: "big", value: 6 });
  });

  it("los Premios Ratta: uno por cada cosa que alguien gana", () => {
    const awards = buildAwards(fullStats(), ids);
    expect(awards.map((a) => `${a.title}: ${a.winnerId}`)).toEqual([
      "Lengua más rápida: g",
      "Más «te quiero»: r",
      "Risa más floja: g",
      "Búho nocturno: r",
      "Paparazzi del chat: r",
      "Puntualidad Ratta: g",
      "Majestad del Trono: r",
      "Récord del Flappy: r",
    ]);
    const slide = byId(buildSlides(fullStats(), ids, names)).awards;
    expect(slide).toMatchObject({
      title: "Premios Ratta 2026",
      score: [
        { name: "Rokito", value: 5 },
        { name: "Giselz", value: 3 },
      ],
      // Con un guion que no se parte en dos líneas.
      footer: "Rokito se lleva más premios: 5\u20113 🏆",
    });
  });

  it("la personalidad de pareja sale de lo que más hacéis", () => {
    const chatty = personality(fullStats());
    expect(chatty.name).toBe("Los Paparazzi empalagosos");
    const quiet = baseStats();
    expect(personality(quiet).name).toBe("Los Tortolitos en construcción");
    quiet.plans = 60;
    quiet.photos = 10;
    expect(personality(quiet).name).toBe("Los Aventureros de carrete infinito");
  });
});
