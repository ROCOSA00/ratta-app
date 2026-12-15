import Link from "next/link";
import { CalendarDays, ChevronRight, Crown, Flame, Heart, Pin } from "lucide-react";
import type { ComponentType } from "react";
import { RattaLogo } from "@/components/shared/RattaLogo";
import { QuestionOfTheDay } from "@/components/features/QuestionOfTheDay";
import { LogButton } from "@/components/features/LogButton";
import { NudgeButtons } from "@/components/features/NudgeButtons";
import { GuideWelcome } from "@/components/features/GuideWelcome";
import { SpotifyCard } from "@/components/features/SpotifyCard";
import { MemoryOfTheDayCard } from "@/components/features/MemoryOfTheDayCard";
import { MomentBanner } from "@/components/features/MomentBanner";
import { AutoRefresh } from "@/components/shared/AutoRefresh";
import { getPrefs } from "@/lib/prefs-server";
import type { HomeCardId } from "@/lib/prefs";
import { getTodayMoment } from "@/lib/moments/get-moments";
import { getNextEvent } from "@/lib/events/get-next-event";
import { eventHref, LOVE_COLOR } from "@/lib/events/load";
import { eventWhenLabel, isMultiDay } from "@/lib/events/when";
import { getCapsules } from "@/lib/capsules/get-capsules";
import { CapsuleHomeCard } from "@/components/features/CapsuleHomeCard";
import { PetHomeCard } from "@/components/features/PetHomeCard";
import { getPets } from "@/lib/pets/get-pet";
import { wrappedPeriod, wrappedTitle, yearLabel } from "@/lib/wrapped/period";
import { WrappedTeaser } from "./WrappedTeaser";
import { getPinnedNote } from "@/lib/notes/get-pinned-note";
import { getPoopSummary } from "@/lib/poop/get-poop-summary";
import { getLatestNudge } from "@/lib/nudges/get-latest-nudge";
import { formatDate, formatRelative } from "@/lib/format-date";
import { daysBetween, madridHour, todayKey, toDateKey } from "@/lib/calendar/date-utils";
import { getTogetherInfo, loveDayLabel } from "@/lib/couple";

function greetingFor(hour: number): string {
  if (hour >= 6 && hour < 13) return "Buenos días";
  if (hour >= 13 && hour < 21) return "Buenas tardes";
  return "Buenas noches";
}

function countdownLabel(startAt: string): string {
  const days = daysBetween(todayKey(), toDateKey(new Date(startAt)));
  if (days <= 0) return "Hoy";
  if (days === 1) return "Mañana";
  return `En ${days} días`;
}

function SectionCard({ tint, tour, children }: { tint: string; tour?: string; children: React.ReactNode }) {
  return (
    <div
      data-tour={tour}
      className="mx-5 rounded-2xl border p-4"
      style={{
        background: `color-mix(in srgb, ${tint} 7%, var(--color-surface))`,
        borderColor: `color-mix(in srgb, ${tint} 20%, var(--color-line))`,
      }}
    >
      {children}
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  tint,
  label,
  right,
}: {
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  tint: string;
  label: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
          style={{ background: `color-mix(in srgb, ${tint} 18%, var(--color-surface))`, color: tint }}
        >
          <Icon size={15} strokeWidth={2.3} />
        </span>
        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: tint }}>
          {label}
        </p>
      </div>
      {right}
    </div>
  );
}

export default async function InicioPage() {
  const [nextEvent, pinnedNote, poopSummary, latestNudge, todayMoment, prefs, { capsules }, pets] = await Promise.all([
    getNextEvent(),
    getPinnedNote(),
    getPoopSummary(),
    getLatestNudge(),
    getTodayMoment(),
    getPrefs(),
    getCapsules(),
    getPets(),
  ]);
  // Tarjetas que has ocultado en Ajustes (en este dispositivo).
  const show = (id: HomeCardId) => !prefs.hiddenHome.includes(id);

  const myName = poopSummary ? poopSummary.displayNameById.get(poopSummary.currentUserId) : undefined;
  const greeting = greetingFor(madridHour(new Date()));
  const together = getTogetherInfo();
  const wrapped = wrappedPeriod(todayKey());

  return (
    <>
      <header
        className="px-5 pb-6"
        style={{
          paddingTop: "calc(env(safe-area-inset-top, 0px) + 1.5rem)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--color-accent-2) 10%, var(--color-bg)) 0%, var(--color-bg) 100%)",
        }}
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <span
            className="flex h-16 w-16 items-center justify-center rounded-[26%] p-3.5 shadow-lg"
            style={{ backgroundImage: "var(--color-gradient)" }}
          >
            <RattaLogo className="h-full w-full text-white" />
          </span>
          <div className="space-y-0.5">
            <h1 className="text-2xl font-bold" style={{ color: "var(--color-ink)" }}>
              {myName ? `${greeting}, ${myName}` : greeting}
            </h1>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              Nuestro pequeño mundo para dos.
            </p>
          </div>

          <div
            data-tour="together"
            className="mt-1 w-full max-w-xs rounded-2xl border px-4 py-3"
            style={{
              background: "color-mix(in srgb, var(--color-accent) 7%, var(--color-surface))",
              borderColor: "color-mix(in srgb, var(--color-accent) 22%, var(--color-line))",
            }}
          >
            <p className="flex items-baseline justify-center gap-1.5">
              <span
                className="font-mono-nums text-3xl font-bold"
                style={{
                  backgroundImage: "var(--color-gradient)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                {together.days}
              </span>
              <span className="text-sm font-semibold" style={{ color: "var(--color-ink)" }}>
                {together.days === 1 ? "día juntos" : "días juntos"} 💞
              </span>
            </p>
            <p className="mt-0.5 text-xs" style={{ color: "var(--color-muted)" }}>
              {together.breakdown}
            </p>
            <p
              className="mt-1.5 text-xs font-semibold"
              style={{ color: together.milestone ? "var(--color-accent)" : "var(--color-muted)" }}
            >
              {together.milestone ?? together.nextLabel}
            </p>
          </div>
        </div>
      </header>

      {/* Inicio resume lo de los dos: se refresca solo cada minuto mientras lo miras. */}
      <AutoRefresh everyMs={60_000} />
      <div className="flex flex-col gap-4 pb-2">
        <MomentBanner moment={todayMoment} />
        {wrapped.complete ? (
          // Temporada de Wrapped: diciembre y enero (el del año) o la semana
          // del aniversario (el del año de pareja).
          <>
            <Link
              href="/wrapped"
              className="love-day relative mx-5 flex items-center gap-3 overflow-hidden rounded-2xl p-4 text-white"
              style={{ background: "linear-gradient(135deg, #140a2e, #7b2ff7 55%, #ff3f8e)" }}
            >
              <span aria-hidden className="love-day-hearts" />
              <span className="capsule-wiggle flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 text-2xl">
                🎁
              </span>
              <div className="relative min-w-0 flex-1">
                <p className="text-sm font-bold">¡Ya está aquí vuestro {wrappedTitle(wrapped)}!</p>
                <p className="mt-0.5 text-xs font-semibold opacity-95">
                  {wrapped.kind === "anniversary"
                    ? `Así fue ${yearLabel(wrapped.year)} juntos`
                    : "Vuestro año juntos, con música y sorpresas 🎶"}
                </p>
              </div>
              <ChevronRight size={18} className="relative" />
            </Link>
            <WrappedTeaser
              edition={wrapped.edition}
              title={wrappedTitle(wrapped)}
              subtitle={
                wrapped.kind === "anniversary"
                  ? `¡Feliz aniversario! Así fue ${yearLabel(wrapped.year)} juntos. ¿Lo veis?`
                  : `Vuestro ${wrapped.year} juntos ya tiene resumen: palabras, emojis, premios… ¿Os atrevéis?`
              }
            />
          </>
        ) : null}
        <CapsuleHomeCard capsules={capsules} />
        {show("pet") ? <PetHomeCard pet={pets[0]} /> : null}
        <GuideWelcome name={myName} />

        {nextEvent && nextEvent.color === LOVE_COLOR ? (
          // El próximo es vuestro día 6: con su tarjeta especial.
          <Link
            href={eventHref(nextEvent)}
            data-tour="next-event"
            className="love-day relative mx-5 flex items-center gap-3 overflow-hidden rounded-2xl p-4 text-white"
            style={{ backgroundImage: "var(--color-gradient)" }}
          >
            <span aria-hidden className="love-day-hearts" />
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20 text-2xl">💞</span>
            <div className="relative min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wide opacity-90">Próximo evento</p>
              <p className="text-sm font-black tracking-wide">{nextEvent.title}</p>
              <p className="mt-0.5 text-xs font-semibold opacity-95">
                {formatDate(nextEvent.start_at)} · {loveDayLabel(nextEvent.day, nextEvent.first_day)}
              </p>
            </div>
            <span className="relative shrink-0 rounded-full bg-white/25 px-2 py-0.5 text-[11px] font-bold">
              {countdownLabel(nextEvent.start_at)}
            </span>
          </Link>
        ) : (
          <Link href={nextEvent ? eventHref(nextEvent) : "/calendario"} data-tour="next-event" className="block">
            <SectionCard tint="var(--color-accent-2)">
              <SectionHeader
                icon={CalendarDays}
                tint="var(--color-accent-2)"
                label="Próximo evento"
                right={<ChevronRight size={16} style={{ color: "var(--color-muted)" }} />}
              />
              {nextEvent ? (
                <>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="text-base font-semibold" style={{ color: "var(--color-ink)" }}>
                      {nextEvent.title}
                    </p>
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                      style={{ background: "var(--color-accent-2)", color: "#ffffff" }}
                    >
                      {isMultiDay(nextEvent) && nextEvent.first_day <= todayKey()
                        ? "🧳 ¡De viaje!"
                        : countdownLabel(nextEvent.start_at)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm" style={{ color: "var(--color-muted)" }}>
                    {eventWhenLabel(nextEvent)}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>
                  No hay ningún evento próximo.
                </p>
              )}
            </SectionCard>
          </Link>
        )}

        {show("memory") ? <MemoryOfTheDayCard /> : null}

        {show("question") ? (
          <div data-tour="question">
            <QuestionOfTheDay />
          </div>
        ) : null}

        {show("nudge") ? (
          <SectionCard tint="var(--color-accent)" tour="nudge">
            <SectionHeader icon={Heart} tint="var(--color-accent)" label="Cariño" />
            {latestNudge ? (
              <p className="mt-2 text-sm" style={{ color: "var(--color-ink)" }}>
                {latestNudge.emoji} <b>{latestNudge.senderName}</b>: {latestNudge.label}
                {" · "}
                <span style={{ color: "var(--color-muted)" }}>{formatRelative(latestNudge.createdAt)}</span>
              </p>
            ) : (
              <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>
                Mándale un mensajito a tu pareja.
              </p>
            )}
            <div className="mt-3">
              <NudgeButtons />
            </div>
          </SectionCard>
        ) : null}

        {show("music") ? <SpotifyCard /> : null}

        {show("trono") ? (
          <SectionCard tint="var(--color-gold)" tour="trono">
            <SectionHeader
              icon={Crown}
              tint="var(--color-gold)"
              label="El Trono"
              right={
                <Link
                  href="/juegos/trono"
                  className="flex items-center gap-0.5 text-xs"
                  style={{ color: "var(--color-muted)" }}
                >
                  Ver más <ChevronRight size={14} />
                </Link>
              }
            />
  
            {poopSummary ? (
              <>
                <div className="mt-3 flex items-center justify-center">
                  <LogButton />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {poopSummary.orderedIds.map((id) => {
                    const s = poopSummary.stats[id];
                    const name =
                      id === poopSummary.currentUserId
                        ? "Tú"
                        : (poopSummary.displayNameById.get(id) ?? "Compañero/a");
                    return (
                      <div
                        key={id}
                        className="rounded-xl p-2.5 text-center"
                        style={{ background: "color-mix(in srgb, var(--color-gold) 10%, var(--color-surface))" }}
                      >
                        <p className="text-xs font-medium" style={{ color: "var(--color-muted)" }}>
                          {name}
                        </p>
                        <p className="font-mono-nums text-xl font-bold" style={{ color: "var(--color-accent)" }}>
                          {s?.today ?? 0}
                        </p>
                        <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>
                          hoy
                        </p>
                        {s && s.streak > 0 ? (
                          <p
                            className="mt-0.5 flex items-center justify-center gap-0.5 text-[11px] font-semibold"
                            style={{ color: "var(--color-gold)" }}
                          >
                            <Flame size={11} /> {s.streak}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                {poopSummary.comparison ? (
                  <p className="mt-2 text-center text-xs" style={{ color: "var(--color-muted)" }}>
                    {poopSummary.comparison}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>
                No perteneces a ningún espacio todavía.
              </p>
            )}
          </SectionCard>
        ) : null}

        {show("pinned") ? (
          <Link href={pinnedNote ? `/notas/${pinnedNote.id}` : "/notas"}>
            <SectionCard tint="var(--color-accent-2)">
              <SectionHeader
                icon={Pin}
                tint="var(--color-accent-2)"
                label="Tu nota fijada"
                right={<ChevronRight size={16} style={{ color: "var(--color-muted)" }} />}
              />
              {pinnedNote ? (
                <>
                  <p className="mt-2 text-base font-semibold" style={{ color: "var(--color-ink)" }}>
                    {pinnedNote.title}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-sm" style={{ color: "var(--color-muted)" }}>
                    {pinnedNote.note_type === "checklist" ? "Lista de tareas · toca para abrirla" : pinnedNote.content}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>
                  No tienes ninguna nota fijada. Ve a Notas y fija una con el
                  icono de chincheta.
                </p>
              )}
            </SectionCard>
          </Link>
        ) : null}
      </div>
    </>
  );
}
