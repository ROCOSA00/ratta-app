import { createClient } from "@/lib/supabase/server";
import { getCurrentSpaceId } from "@/lib/spaces/get-current-space";
import { getAuthUser } from "@/lib/auth/get-user";
import { addDays, daysBetween, todayKey } from "@/lib/calendar/date-utils";
import { TOGETHER_SINCE } from "@/lib/couple";
import { zonedInputToUTC } from "@/lib/format-date";
import { REACTION_EMOJIS } from "@/lib/chat/types";
import { LOVE_COLOR } from "@/lib/events/load";
import { occurrenceDays, seriesStartDay, type Series } from "@/lib/events/recurrence";
import { seriesLastDay, spanDaysInRange, spanLength } from "@/lib/events/span";
import { nailStats } from "@/lib/nails/stats";
import { PET_BUCKET } from "@/lib/pets/config";
import { wrappedPeriod, type WrappedPeriod } from "./period";
import { buildSlides, type Slide } from "./slides";
import { chatStatsFromRpc, emptyChatStats, sum, type NailsStats, type PetStats, type WrappedStats } from "./stats";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Lo que duran los enlaces de las fotos (una hora da para verlo varias veces). */
const PHOTO_URL_SECONDS = 60 * 60;

/** Cuántas filas cumplen la consulta (lo cuenta la base de datos, sin traerlas). */
async function count(query: PromiseLike<{ count: number | null }>): Promise<number> {
  const { count: c } = await query;
  return c ?? 0;
}

async function perPerson(ids: string[], counter: (id: string) => Promise<number>): Promise<Record<string, number>> {
  const values = await Promise.all(ids.map(counter));
  return Object.fromEntries(ids.map((id, i) => [id, values[i] ?? 0]));
}

const pickRandom = <T>(items: T[]): T | undefined => items[Math.floor(Math.random() * items.length)];

async function signedUrl(supabase: Supabase, bucket: string, path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, PHOTO_URL_SECONDS);
  return data?.signedUrl ?? null;
}

type EventRow = Series & { title: string; color: string | null };
type PetRow = { id: string; name: string; emoji: string; born_on: string; photo_path: string | null };

/** El año de vuestra mascota (la primera que añadisteis). */
async function collectPet(supabase: Supabase, spaceId: string, period: WrappedPeriod, pet: PetRow): Promise<PetStats> {
  const [{ data: weightRows }, { data: photoRows }, events] = await Promise.all([
    supabase.from("pet_weights").select("day, grams").eq("space_id", spaceId).eq("pet_id", pet.id)
      .gte("day", period.from).lte("day", period.to).order("day"),
    supabase.from("pet_photos").select("storage_path").eq("space_id", spaceId).eq("pet_id", pet.id)
      .gte("taken_on", period.from).lte("taken_on", period.to),
    count(
      supabase.from("pet_events").select("id", { count: "exact", head: true }).eq("space_id", spaceId).eq("pet_id", pet.id)
        .gte("day", period.from).lte("day", period.to),
    ),
  ]);
  const weights = (weightRows ?? []) as { day: string; grams: number }[];
  const photos = (photoRows ?? []) as { storage_path: string }[];
  // Una foto suya de este año, o la de su ficha.
  const photoUrl = await signedUrl(supabase, PET_BUCKET, pickRandom(photos)?.storage_path ?? pet.photo_path);
  return {
    name: pet.name,
    emoji: pet.emoji,
    bornOn: pet.born_on,
    photoUrl,
    photos: photos.length,
    events,
    firstGrams: weights[0]?.grams ?? null,
    lastGrams: weights[weights.length - 1]?.grams ?? null,
  };
}

/** El reto de las uñas (de quien lo haya empezado). */
async function collectNails(
  supabase: Supabase,
  spaceId: string,
  period: WrappedPeriod,
  challenge: { user_id: string; started_on: string },
): Promise<NailsStats | null> {
  const start = challenge.started_on > period.from ? challenge.started_on : period.from;
  if (start > period.to) return null;
  const { data } = await supabase.from("nail_bites").select("day, count, reported_by").eq("space_id", spaceId)
    .eq("user_id", challenge.user_id).gte("day", start).lte("day", period.to);
  const bites = (data ?? []) as { day: string; count: number; reported_by: string | null }[];
  const stats = nailStats(start, period.to, bites.map((b) => ({ day: b.day, count: b.count, note: null })));
  return {
    userId: challenge.user_id,
    best: stats.best,
    cleanDays: stats.cleanDays,
    totalBites: stats.totalBites,
    reportedByPartner: bites
      .filter((b) => b.reported_by && b.reported_by !== challenge.user_id)
      .reduce((total, b) => total + b.count, 0),
  };
}

async function collect(supabase: Supabase, spaceId: string, ids: string[], period: WrappedPeriod): Promise<WrappedStats> {
  // El periodo en instantes: desde las 00:00 del primer día hasta las 00:00
  // del día siguiente al último (hora de Madrid).
  const fromIso = zonedInputToUTC(`${period.from}T00:00`).toISOString();
  const toIso = zonedInputToUTC(`${addDays(period.to, 1)}T00:00`).toISOString();
  const head = { count: "exact" as const, head: true };

  const momentsOf = (id: string, onTime: boolean) => {
    let q = supabase.from("moment_photos").select("id", head).eq("space_id", spaceId).eq("user_id", id)
      .gte("day", period.from).lte("day", period.to);
    if (onTime) q = q.eq("late_seconds", 0);
    return count(q);
  };
  const tronoOf = (id: string) =>
    count(
      supabase.from("poop_entries").select("id", head).eq("space_id", spaceId).eq("user_id", id)
        .gte("logged_at", fromIso).lt("logged_at", toIso),
    );

  const [
    { data: chatRaw },
    reactionCounts,
    moments,
    momentsOnTime,
    trono,
    { data: series },
    { data: memoryRows },
    { data: heartRows },
    { data: flappyRows },
    wishesDone,
    capsulesOpened,
    eventPhotos,
    dayPhotos,
    { data: answerRows },
    { data: petRows },
    { data: challengeRows },
  ] = await Promise.all([
    supabase.rpc("wrapped_chat_stats", { p_space_id: spaceId, p_from: fromIso, p_to: toIso }),
    Promise.all(
      REACTION_EMOJIS.map((emoji) =>
        count(
          supabase.from("message_reactions").select("message_id", head).eq("space_id", spaceId).eq("emoji", emoji)
            .gte("updated_at", fromIso).lt("updated_at", toIso),
        ),
      ),
    ),
    perPerson(ids, (id) => momentsOf(id, false)),
    perPerson(ids, (id) => momentsOf(id, true)),
    perPerson(ids, tronoOf),
    supabase.from("events").select("title, start_at, end_at, all_day, recurrence, recurrence_until, skipped_days, color")
      .eq("space_id", spaceId).lt("start_at", toIso),
    supabase.from("memories").select("storage_path, caption").eq("space_id", spaceId)
      .gte("created_at", fromIso).lt("created_at", toIso),
    supabase.from("heart_taps").select("user_id, count").eq("space_id", spaceId)
      .gte("day", period.from).lte("day", period.to),
    supabase.from("game_days").select("user_id, best").eq("space_id", spaceId).eq("game", "flappy")
      .gte("day", period.from).lte("day", period.to),
    count(
      supabase.from("wishes").select("id", head).eq("space_id", spaceId)
        .gte("done_at", fromIso).lt("done_at", toIso),
    ),
    count(
      supabase.from("capsules").select("id", head).eq("space_id", spaceId)
        .gte("opened_at", fromIso).lt("opened_at", toIso),
    ),
    count(
      supabase.from("event_photos").select("id", head).eq("space_id", spaceId)
        .gte("created_at", fromIso).lt("created_at", toIso),
    ),
    count(
      supabase.from("day_photos").select("id", head).eq("space_id", spaceId)
        .gte("day", period.from).lte("day", period.to),
    ),
    // Las respuestas a la pregunta del día (la tuya siempre; la de tu
    // pareja, solo en las que respondiste tú: así funciona su RLS).
    supabase.from("question_answers").select("round_id, user_id, question_rounds!inner(space_id, round_date)")
      .eq("question_rounds.space_id", spaceId)
      .gte("question_rounds.round_date", period.from).lte("question_rounds.round_date", period.to),
    supabase.from("pets").select("id, name, emoji, born_on, photo_path").eq("space_id", spaceId)
      .order("created_at", { ascending: true }).limit(1),
    supabase.from("nail_challenges").select("user_id, started_on").eq("space_id", spaceId)
      .order("started_on", { ascending: true }).limit(1),
  ]);

  const chat = chatRaw ? chatStatsFromRpc(chatRaw, ids) : emptyChatStats(ids);

  // Planes: cada vez que tocaba alguno en el periodo; los viajes, aparte.
  let plans = 0;
  let loveDays = 0;
  const perMonth: Record<string, number> = {};
  const trips = { count: 0, days: 0, longest: null as { title: string; days: number } | null };
  for (const row of (series ?? []) as EventRow[]) {
    const times = occurrenceDays(row, period.from, period.to);
    if (row.color === LOVE_COLOR) {
      loveDays += times.length;
      continue;
    }
    plans += times.length;
    for (const day of times) perMonth[day.slice(0, 7)] = (perMonth[day.slice(0, 7)] ?? 0) + 1;

    const first = seriesStartDay(row);
    const last = seriesLastDay(row);
    if (last > first) {
      const inside = spanDaysInRange(first, last, period.from, period.to).length;
      if (inside > 0) {
        trips.count += 1;
        trips.days += inside;
        const length = spanLength(first, last);
        if (!trips.longest || length > trips.longest.days) trips.longest = { title: row.title, days: length };
      }
    }
  }
  const [busiest] = Object.entries(perMonth).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  const hearts: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  for (const r of (heartRows ?? []) as { user_id: string; count: number }[]) {
    hearts[r.user_id] = (hearts[r.user_id] ?? 0) + r.count;
  }
  const flappyBest: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  for (const r of (flappyRows ?? []) as { user_id: string; best: number }[]) {
    flappyBest[r.user_id] = Math.max(flappyBest[r.user_id] ?? 0, r.best);
  }

  // Preguntas del día que respondisteis los dos.
  const answeredBy = new Map<string, Set<string>>();
  for (const a of (answerRows ?? []) as { round_id: string; user_id: string }[]) {
    const who = answeredBy.get(a.round_id) ?? new Set<string>();
    who.add(a.user_id);
    answeredBy.set(a.round_id, who);
  }
  const questionsTogether = [...answeredBy.values()].filter((who) => who.size >= 2).length;

  const memories = (memoryRows ?? []) as { storage_path: string; caption: string | null }[];
  const picked = pickRandom(memories);
  const pet = ((petRows ?? []) as PetRow[])[0];
  const challenge = ((challengeRows ?? []) as { user_id: string; started_on: string }[])[0];

  const [memoryUrl, petStats, nails] = await Promise.all([
    signedUrl(supabase, "memories", picked?.storage_path),
    pet ? collectPet(supabase, spaceId, period, pet) : Promise.resolve(null),
    challenge ? collectNails(supabase, spaceId, period, challenge) : Promise.resolve(null),
  ]);

  const memoriesCount = memories.length;
  return {
    period,
    days: daysBetween(period.from, period.to) + 1,
    daysTogether: daysBetween(TOGETHER_SINCE, period.to) + 1,
    chat,
    reactions: Object.fromEntries(REACTION_EMOJIS.map((emoji, i) => [emoji, reactionCounts[i] ?? 0])),
    moments,
    momentsOnTime,
    plans,
    loveDays,
    busiestMonth: busiest ? { month: busiest[0], count: busiest[1] } : null,
    trips,
    memories: memoriesCount,
    photos: sum(chat.photos) + sum(moments) + memoriesCount + eventPhotos + dayPhotos + (petStats?.photos ?? 0),
    hearts,
    flappyBest,
    trono,
    wishesDone,
    capsulesOpened,
    questionsTogether,
    pet: petStats,
    nails,
    memoryPhoto: memoryUrl && picked ? { url: memoryUrl, caption: picked.caption } : null,
  };
}

export type Wrapped = { period: WrappedPeriod; slides: Slide[] };

/** Las pantallas del Wrapped de vuestro espacio (o null si no hay espacio). */
export async function getWrapped(): Promise<Wrapped | null> {
  const spaceId = await getCurrentSpaceId();
  if (!spaceId) return null;

  const supabase = await createClient();
  const [{ data: auth }, { data: members }, { data: profiles }] = await Promise.all([
    getAuthUser(),
    supabase.from("space_members").select("user_id").eq("space_id", spaceId),
    supabase.from("profiles").select("id, display_name"),
  ]);
  const myId = auth.user?.id;
  // Tú primero.
  const ids = ((members ?? []) as { user_id: string }[])
    .map((m) => m.user_id)
    .sort((a, b) => (a === myId ? -1 : b === myId ? 1 : 0));
  const names: Record<string, string> = {};
  for (const p of (profiles ?? []) as { id: string; display_name: string | null }[]) {
    names[p.id] = p.display_name ?? "Tu pareja";
  }

  const period = wrappedPeriod(todayKey());
  const stats = await collect(supabase, spaceId, ids, period);
  return { period, slides: buildSlides(stats, ids, names) };
}
