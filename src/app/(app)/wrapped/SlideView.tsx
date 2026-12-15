"use client";

import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import { Check, Music2, RotateCcw, Share2, X } from "lucide-react";
import type { Row, Slide, Theme } from "@/lib/wrapped/slides";

const fmt = new Intl.NumberFormat("es-ES");

/** Retraso de la animación de entrada de una pieza. */
const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

function reducedMotion(): boolean {
  return (
    document.documentElement.dataset.motion === "reduced" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** El número sube de 0 a su valor (salvo con las animaciones quitadas). */
function CountUp({ value, wait = 0 }: { value: number; wait?: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (reducedMotion()) {
      setShown(value);
      return;
    }
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now + wait;
      const t = Math.max(0, Math.min(1, (now - start) / 1400));
      setShown(Math.round(value * (1 - Math.pow(1 - t, 4))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, wait]);
  return <>{fmt.format(shown)}</>;
}

// ---------------------------------------------------------------------
// Fondos
// ---------------------------------------------------------------------

/** Las formas que se mueven detrás de cada pantalla. */
function Backdrop({ theme }: { theme: Theme }) {
  const soft = `${theme.fg}1f`;
  const accent = `${theme.accent}`;
  switch (theme.motif) {
    case "blobs":
      return (
        <>
          <span className="wr-float absolute -left-24 -top-16 h-80 w-80 rounded-[42%_58%_63%_37%] opacity-25" style={{ background: "#ffffff", "--t": "11s", "--x": "40px", "--y": "50px" } as CSSProperties} />
          <span className="wr-float absolute -bottom-28 -right-20 h-96 w-96 rounded-[61%_39%_45%_55%] opacity-90" style={{ background: theme.bg2, "--t": "13s", "--x": "-30px", "--y": "-40px" } as CSSProperties} />
        </>
      );
    case "stars":
      return (
        <>
          {Array.from({ length: 22 }, (_, i) => (
            <span
              key={i}
              className="wr-twinkle absolute text-xs"
              style={{
                left: `${(i * 37) % 100}%`,
                top: `${(i * 53 + 7) % 100}%`,
                color: i % 3 === 0 ? accent : theme.fg,
                "--d": `${(i * 170) % 2400}ms`,
                "--t": `${2 + (i % 4) * 0.6}s`,
              } as CSSProperties}
            >
              ✦
            </span>
          ))}
          <span className="wr-float absolute -right-24 top-1/3 h-72 w-72 rounded-full opacity-40 blur-3xl" style={{ background: accent }} />
        </>
      );
    case "rings":
      return (
        <span className="wr-spin absolute -right-40 -top-40 h-[34rem] w-[34rem]" style={{ "--t": "40s" } as CSSProperties}>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="absolute rounded-full border-[14px]"
              style={{ inset: `${i * 3.2}rem`, borderColor: i % 2 ? soft : `${accent}55`, borderStyle: i === 1 ? "dashed" : "solid" }}
            />
          ))}
        </span>
      );
    case "stripes":
      return (
        <span
          className="wr-float absolute -inset-20 opacity-50"
          style={{
            background: `repeating-linear-gradient(-35deg, transparent 0 46px, ${accent}33 46px 70px)`,
            "--t": "8s",
            "--x": "-46px",
            "--y": "0px",
          } as CSSProperties}
        />
      );
    case "hearts":
      return (
        <>
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              className="wr-float absolute"
              style={{
                left: `${(i * 29 + 5) % 95}%`,
                top: `${(i * 41 + 11) % 95}%`,
                fontSize: `${1.2 + (i % 4) * 0.7}rem`,
                opacity: 0.35,
                "--t": `${6 + (i % 5)}s`,
                "--x": `${(i % 2 ? 1 : -1) * 18}px`,
                "--y": "-40px",
              } as CSSProperties}
            >
              {i % 3 === 0 ? "💛" : "🤍"}
            </span>
          ))}
        </>
      );
    case "grid":
      return (
        <span
          className="wr-float absolute -inset-10 opacity-40"
          style={{
            backgroundImage: `linear-gradient(${soft} 2px, transparent 2px), linear-gradient(90deg, ${soft} 2px, transparent 2px)`,
            backgroundSize: "44px 44px",
            "--t": "10s",
            "--x": "44px",
            "--y": "44px",
          } as CSSProperties}
        />
      );
    case "burst":
      return (
        <span
          className="wr-spin absolute left-1/2 top-1/2 h-[180vmax] w-[180vmax] -translate-x-1/2 -translate-y-1/2 opacity-25"
          style={{
            background: `repeating-conic-gradient(${theme.fg} 0deg 6deg, transparent 6deg 18deg)`,
            "--t": "60s",
          } as CSSProperties}
        />
      );
  }
}

/** Una cinta que pasa de lado a lado con un texto repetido. */
function Marquee({ text, theme, className = "" }: { text: string; theme: Theme; className?: string }) {
  const chunk = Array.from({ length: 6 }, () => `${text} ✦ `).join("");
  return (
    <div
      className={`pointer-events-none absolute left-[-10%] w-[120%] overflow-hidden py-2 ${className}`}
      style={{ background: theme.accent, color: theme.bg }}
      aria-hidden
    >
      <div className="wr-marquee flex w-max whitespace-nowrap text-sm font-black uppercase tracking-widest">
        <span>{chunk}</span>
        <span>{chunk}</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------
// Piezas
// ---------------------------------------------------------------------

function Kicker({ children, ms = 0 }: { children: ReactNode; ms?: number }) {
  return (
    <p className="wr-a text-base font-bold leading-snug opacity-90" style={delay(ms)}>
      {children}
    </p>
  );
}

function Bars({ rows, theme, ms = 0, suffix = "" }: { rows: Row[]; theme: Theme; ms?: number; suffix?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="flex w-full flex-col gap-4">
      {rows.map((row, i) => (
        <div key={row.name} className="wr-a" style={delay(ms + i * 180)}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <span className="truncate text-lg font-bold">{row.name}</span>
            <span className="tabular-nums text-2xl font-black">
              {fmt.format(row.value)}
              {suffix ? <span className="text-base">{suffix}</span> : null}
            </span>
          </div>
          <span className="block h-5 overflow-hidden rounded-full" style={{ background: `${theme.fg}26` }}>
            <span
              className="wr-bar-x block h-full rounded-full"
              style={{ width: `${Math.max(3, (row.value / max) * 100)}%`, background: theme.accent, ...delay(ms + 200 + i * 180) }}
            />
          </span>
        </div>
      ))}
    </div>
  );
}

function Confetti({ colors }: { colors: string[] }) {
  return (
    <span className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
      {Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2;
        const distance = 120 + (i % 5) * 40;
        return (
          <span
            key={i}
            className="wr-confetti absolute h-3 w-2 rounded-sm"
            style={{
              background: colors[i % colors.length],
              "--x": `${Math.cos(angle) * distance}px`,
              "--y": `${Math.sin(angle) * distance + 80}px`,
              "--r": `${(i % 2 ? 1 : -1) * (200 + i * 20)}deg`,
              "--d": `${(i % 4) * 40}ms`,
            } as CSSProperties}
          />
        );
      })}
    </span>
  );
}

// ---------------------------------------------------------------------
// Cada tipo de pantalla
// ---------------------------------------------------------------------

export type SlideActions = {
  /** Respuesta elegida en el quiz ("?" si se lo saltó). */
  answer: string | undefined;
  onAnswer: (choice: string) => void;
  onStart: () => void;
  onReplay: () => void;
  onClose: () => void;
  onShare: () => void;
  sharing: boolean;
  playlistUrl: string;
};

function Content({ slide, actions }: { slide: Slide; actions: SlideActions }) {
  const { theme } = slide;
  switch (slide.kind) {
    case "intro":
      return (
        <div className="flex flex-col items-start gap-5 text-left">
          <p className="wr-a text-sm font-black uppercase tracking-[0.3em]" style={{ ...delay(0), color: theme.accent }}>
            {slide.couple}
          </p>
          <h1 className="wr-a wr-zoom font-black leading-[0.9] tracking-tight" style={{ ...delay(150), fontSize: "clamp(3.2rem, 17vw, 5.5rem)" }}>
            {slide.title.replace(" · ", " ").split(" ").map((word, i) => (
              <span key={i} className="block">
                {word}
              </span>
            ))}
          </h1>
          <p className="wr-a text-xl font-semibold leading-snug opacity-95" style={delay(500)}>
            {slide.subtitle}
          </p>
          <button
            type="button"
            data-no-nav
            onClick={actions.onStart}
            className="wr-a wr-pulse mt-4 flex items-center gap-2 rounded-full px-8 py-4 text-lg font-black shadow-2xl"
            style={{ ...delay(800), background: theme.accent, color: theme.bg }}
          >
            ▶ Empezar
          </button>
          <p className="wr-a flex items-center gap-1.5 text-xs font-semibold opacity-75" style={delay(1000)}>
            <Music2 size={13} /> Con música · desliza o toca para avanzar
          </p>
        </div>
      );

    case "big":
      return (
        <div className="flex flex-col items-start gap-3 text-left">
          <span className="wr-a wr-pop text-7xl" style={delay(0)}>
            {slide.emoji}
          </span>
          <Kicker ms={150}>{slide.kicker}</Kicker>
          <p
            className="wr-a wr-zoom tabular-nums font-black leading-none tracking-tight"
            style={{ ...delay(300), color: theme.accent, fontSize: "clamp(4rem, 24vw, 8rem)" }}
          >
            <CountUp value={slide.value} wait={300} />
          </p>
          <p className="wr-a text-2xl font-black leading-tight" style={delay(550)}>
            {slide.unit}
          </p>
          <div className="mt-4 flex flex-col gap-2">
            {slide.lines.map((line, i) => (
              <p key={line} className="wr-a wr-left text-base font-semibold leading-snug opacity-95" style={delay(1300 + i * 500)}>
                {line}
              </p>
            ))}
          </div>
        </div>
      );

    case "versus":
      return (
        <div className="flex w-full flex-col items-start gap-3 text-left">
          <span className="wr-a wr-pop text-6xl" style={delay(0)}>
            {slide.emoji}
          </span>
          <Kicker ms={150}>{slide.kicker}</Kicker>
          <h2 className="wr-a text-5xl font-black leading-none tracking-tight" style={{ ...delay(300), color: theme.accent }}>
            {slide.title}
          </h2>
          <div className="mt-6 w-full">
            <Bars rows={slide.rows} theme={theme} ms={600} suffix={slide.id === "moments" ? "\u00a0%" : ""} />
          </div>
          <p className="wr-a mt-6 text-lg font-bold leading-snug" style={delay(1700)}>
            {slide.footer}
          </p>
        </div>
      );

    case "quiz": {
      const answered = actions.answer !== undefined;
      const right = actions.answer === slide.answerId;
      return (
        <div className="relative flex w-full flex-col items-start gap-4 text-left">
          <span className="wr-a wr-pop text-6xl" style={delay(0)}>
            {slide.emoji}
          </span>
          <h2 className="wr-a text-4xl font-black leading-tight tracking-tight" style={delay(150)}>
            {slide.question}
          </h2>
          {!answered ? (
            <div className="mt-4 flex w-full flex-col gap-3">
              {slide.options.map((option, i) => (
                <button
                  key={option.id}
                  type="button"
                  data-no-nav
                  onClick={() => actions.onAnswer(option.id)}
                  className="wr-a rounded-2xl border-[3px] px-5 py-4 text-left text-2xl font-black"
                  style={{ ...delay(450 + i * 150), borderColor: theme.fg, background: `${theme.fg}14` }}
                >
                  {option.name}
                </button>
              ))}
              <button
                type="button"
                data-no-nav
                onClick={() => actions.onAnswer("?")}
                className="wr-a mt-1 self-start text-sm font-bold underline underline-offset-4 opacity-80"
                style={delay(800)}
              >
                Ni idea, ¡dímelo!
              </button>
            </div>
          ) : (
            <div key="reveal" className="relative mt-2 flex w-full flex-col items-start gap-3">
              <Confetti colors={[theme.accent, theme.fg, "#ff3f8e", "#2f3bff", "#ffd23f"]} />
              {actions.answer !== "?" ? (
                <p className="wr-a wr-pop flex items-center gap-2 text-lg font-black" style={delay(0)}>
                  {right ? (
                    <>
                      <Check size={22} strokeWidth={3} /> ¡Acertaste!
                    </>
                  ) : (
                    <>
                      <X size={22} strokeWidth={3} /> ¡Pues no!
                    </>
                  )}
                </p>
              ) : null}
              <p
                className="wr-a wr-zoom font-black leading-none tracking-tight"
                style={{ ...delay(150), color: theme.accent, fontSize: "clamp(3rem, 16vw, 5rem)" }}
              >
                {slide.reveal}
              </p>
              <div className="mt-4 w-full">
                <Bars rows={slide.rows} theme={theme} ms={450} />
              </div>
              <p className="wr-a mt-4 text-lg font-bold leading-snug" style={delay(1400)}>
                {slide.footer}
              </p>
            </div>
          )}
        </div>
      );
    }

    case "top":
      return (
        <div className="flex w-full flex-col items-start gap-3 text-left">
          <Kicker>{slide.kicker}</Kicker>
          {slide.big ? (
            <>
              <span className="wr-a wr-pop leading-none" style={{ ...delay(200), fontSize: "clamp(6rem, 38vw, 10rem)" }}>
                {slide.title}
              </span>
              <div className="mt-6 flex w-full justify-between gap-2">
                {slide.items.slice(1).map((item, i) => (
                  <div key={item.label} className="wr-a flex flex-col items-center gap-1" style={delay(900 + i * 150)}>
                    <span className="text-4xl">{item.label}</span>
                    <span className="tabular-nums text-xs font-bold opacity-80">#{i + 2}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="mt-2 flex w-full flex-col gap-1">
              {slide.items.map((item, i) => (
                <div key={item.label} className="wr-a wr-left flex items-baseline gap-4" style={delay(250 + i * 220)}>
                  <span className="tabular-nums w-8 text-2xl font-black" style={{ color: theme.accent }}>
                    {i + 1}
                  </span>
                  <span className={`truncate font-black leading-tight ${i === 0 ? "text-5xl" : "text-3xl"}`}>{item.label}</span>
                  <span className="tabular-nums ml-auto shrink-0 text-sm font-bold opacity-70">×{fmt.format(item.value)}</span>
                </div>
              ))}
            </div>
          )}
          <p className="wr-a mt-6 text-base font-bold leading-snug" style={delay(1500)}>
            {slide.footer}
          </p>
        </div>
      );

    case "hours": {
      const max = Math.max(1, ...slide.hours);
      return (
        <div className="flex w-full flex-col items-start gap-3 text-left">
          <Kicker>{slide.kicker}</Kicker>
          <h2 className="wr-a wr-zoom font-black leading-none tracking-tight" style={{ ...delay(200), color: theme.accent, fontSize: "clamp(3.2rem, 17vw, 5.5rem)" }}>
            {slide.title}
          </h2>
          <div className="mt-8 flex h-44 w-full items-end gap-[3px]" aria-hidden>
            {slide.hours.map((value, hour) => (
              <span
                key={hour}
                className="wr-bar-y flex-1 rounded-t-md"
                style={{
                  height: `${Math.max(3, (value / max) * 100)}%`,
                  background: hour === slide.peak ? theme.accent : `${theme.fg}55`,
                  ...delay(500 + hour * 35),
                }}
              />
            ))}
          </div>
          <div className="tabular-nums flex w-full justify-between text-xs font-bold opacity-70" aria-hidden>
            <span>0 h</span>
            <span>6 h</span>
            <span>12 h</span>
            <span>18 h</span>
            <span>23 h</span>
          </div>
          <p className="wr-a mt-6 text-xl font-black leading-snug" style={delay(1600)}>
            {slide.footer}
          </p>
        </div>
      );
    }

    case "quote":
      return (
        <div className="flex w-full flex-col items-start gap-4 text-left">
          <Kicker>{slide.kicker}</Kicker>
          <span className="wr-a wr-pop -mb-8 font-black leading-none" style={{ ...delay(200), color: theme.accent, fontSize: "8rem" }}>
            “
          </span>
          <blockquote className="wr-a break-words text-3xl font-black leading-tight" style={delay(400)}>
            {slide.quote}
          </blockquote>
          <p className="wr-a member-signature text-2xl" style={{ ...delay(900), color: theme.accent }}>
            — {slide.author}
          </p>
          <p className="wr-a mt-4 text-base font-bold opacity-90" style={delay(1300)}>
            {slide.footer}
          </p>
        </div>
      );

    case "photo":
      return (
        <div className="flex w-full flex-col items-center gap-4 text-center">
          <Kicker>{slide.kicker}</Kicker>
          <figure
            className="wr-polaroid w-[68%] max-w-[260px] rounded-md bg-white p-2.5 pb-4 text-[#1b1216] shadow-2xl"
            style={delay(250)}
          >
            {slide.url ? (
              <Image src={slide.url} alt="" width={520} height={520} unoptimized className="aspect-square w-full rounded-sm object-cover" />
            ) : (
              <span className="flex aspect-square w-full items-center justify-center rounded-sm bg-[#f4ece6] text-8xl">{slide.emoji}</span>
            )}
            {slide.caption ? <figcaption className="member-signature mt-2 text-xl leading-tight">{slide.caption}</figcaption> : null}
          </figure>
          <h2 className="wr-a text-4xl font-black leading-tight tracking-tight" style={{ ...delay(800), color: theme.accent }}>
            {slide.title}
          </h2>
          {slide.lines.map((line, i) => (
            <p key={line} className="wr-a text-base font-semibold leading-snug" style={delay(1100 + i * 350)}>
              {line}
            </p>
          ))}
        </div>
      );

    case "awards": {
      const [a, b] = slide.score;
      return (
        <div className="flex w-full flex-col items-start gap-2 text-left">
          <h2 className="wr-a wr-zoom text-4xl font-black leading-none tracking-tight" style={{ ...delay(0), color: theme.accent }}>
            🏆 {slide.title}
          </h2>
          <div className="mt-3 flex w-full flex-col gap-1">
            {slide.awards.map((award, i) => (
              <div
                key={award.title}
                className="wr-a wr-left flex items-center gap-3 rounded-xl px-3 py-1.5"
                style={{ ...delay(300 + i * 160), background: `${theme.fg}12` }}
              >
                <span className="text-2xl">{award.emoji}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold opacity-90">{award.title}</span>
                <span className="shrink-0 text-base font-black" style={{ color: theme.accent }}>
                  {award.winner}
                </span>
              </div>
            ))}
          </div>
          {a && b ? (
            <div className="wr-a mt-3 flex w-full items-center justify-center gap-4" style={delay(400 + slide.awards.length * 160)}>
              <span className="truncate text-lg font-bold">{a.name}</span>
              <span className="tabular-nums text-4xl font-black" style={{ color: theme.accent }}>
                {a.value}-{b.value}
              </span>
              <span className="truncate text-lg font-bold">{b.name}</span>
            </div>
          ) : null}
          <p className="wr-a text-base font-bold" style={delay(700 + slide.awards.length * 160)}>
            {slide.footer}
          </p>
        </div>
      );
    }

    case "personality":
      return (
        <div className="relative flex w-full flex-col items-center gap-4 text-center">
          <span
            className="wr-aura pointer-events-none absolute left-1/2 top-[18%] h-72 w-72 -translate-x-1/2 rounded-full opacity-80 blur-3xl"
            style={{ background: `conic-gradient(from 0deg, ${slide.colors[0]}, ${slide.colors[1]}, ${slide.colors[0]})` }}
            aria-hidden
          />
          <div className="relative">
            <Kicker>{slide.kicker}</Kicker>
          </div>
          <span className="wr-a wr-pop relative text-8xl" style={delay(300)}>
            {slide.emoji}
          </span>
          <h2 className="wr-a wr-zoom relative text-5xl font-black leading-[0.95] tracking-tight" style={{ ...delay(700), color: theme.accent }}>
            {slide.name}
          </h2>
          <p className="wr-a relative text-lg font-semibold leading-snug" style={delay(1200)}>
            {slide.description}
          </p>
          <div className="wr-a relative flex flex-wrap justify-center gap-2" style={delay(1600)}>
            {slide.traits.map((trait) => (
              <span key={trait} className="rounded-full px-3 py-1 text-sm font-bold" style={{ background: `${theme.fg}1f` }}>
                {trait}
              </span>
            ))}
          </div>
        </div>
      );

    case "summary": {
      const columns: [string, string[]][] = [
        ["Palabras top", slide.words],
        ["Emojis top", slide.emojis],
      ];
      return (
        <div className="flex w-full flex-col gap-4 text-left">
          <div className="wr-a wr-zoom rounded-3xl p-5 shadow-2xl" style={{ ...delay(0), background: `${theme.bg}e6`, border: `1px solid ${theme.fg}22`, backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
            <p className="text-xs font-black uppercase tracking-[0.25em]" style={{ color: theme.accent }}>
              {slide.title}
            </p>
            <p className="mt-1 text-3xl font-black leading-tight">{slide.couple}</p>
            <p className="mt-3 inline-block rounded-full px-3 py-1 text-sm font-black" style={{ background: theme.accent, color: theme.bg }}>
              {slide.personality}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-4">
              {columns.map(([label, items]) => (
                <div key={label}>
                  <p className="text-xs font-semibold opacity-70">{label}</p>
                  {items.length > 0 ? (
                    items.map((item, i) => (
                      <p key={item} className="truncate text-lg font-black leading-snug">
                        <span style={{ color: theme.accent }}>{i + 1}</span> {item}
                      </p>
                    ))
                  ) : (
                    <p className="text-lg font-black">—</p>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
              {slide.stats.map((stat) => (
                <div key={stat.label}>
                  <p className="text-xs font-semibold opacity-70">{stat.label}</p>
                  <p className="tabular-nums text-3xl font-black leading-none">{stat.value}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm font-semibold opacity-90">{slide.closing}</p>
          </div>

          <div className="wr-a flex flex-wrap gap-2" style={delay(500)}>
            <button
              type="button"
              data-no-nav
              onClick={actions.onShare}
              disabled={actions.sharing}
              className="flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3.5 text-base font-black disabled:opacity-60"
              style={{ background: theme.accent, color: theme.bg }}
            >
              <Share2 size={18} /> {actions.sharing ? "Preparando…" : "Compartir"}
            </button>
            <a
              href={actions.playlistUrl}
              target="_blank"
              rel="noreferrer"
              data-no-nav
              className="flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3.5 text-base font-bold"
              style={{ background: `${theme.fg}1f` }}
            >
              <Music2 size={18} /> Playlist
            </a>
          </div>
          <div className="wr-a flex gap-2" style={delay(700)}>
            <button
              type="button"
              data-no-nav
              onClick={actions.onReplay}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-3 text-sm font-bold"
              style={{ background: `${theme.fg}14` }}
            >
              <RotateCcw size={15} /> Ver otra vez
            </button>
            <button
              type="button"
              data-no-nav
              onClick={actions.onClose}
              className="flex flex-1 items-center justify-center rounded-full px-4 py-3 text-sm font-bold"
              style={{ background: `${theme.fg}14` }}
            >
              Cerrar
            </button>
          </div>
        </div>
      );
    }
  }
}

/** Pantallas con la cinta de abajo. */
const WITH_MARQUEE: Slide["kind"][] = ["intro", "personality"];

/**
 * Encoge el contenido si no cabe (móviles pequeños, letra grande): así
 * nunca se sale por arriba ni por abajo.
 */
function FitToScreen({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content) return;
    const measure = () => {
      const needed = content.offsetHeight;
      const available = box.clientHeight;
      setScale(needed > available ? Math.max(0.55, available / needed) : 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={outer} className="flex h-full w-full items-center justify-center">
      <div
        ref={inner}
        className="w-full max-w-md shrink-0"
        style={scale < 1 ? { transform: `scale(${scale})`, transformOrigin: "center" } : undefined}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Una pantalla del Wrapped a pantalla completa. Solo se anima la que se
 * está viendo (`active`); las de los lados, mientras se desliza, enseñan
 * solo el fondo.
 */
export const SlideView = memo(function SlideView({
  slide,
  active,
  marqueeText,
  actions,
}: {
  slide: Slide;
  active: boolean;
  marqueeText: string;
  actions: SlideActions;
}) {
  const { theme } = slide;
  const marquee = WITH_MARQUEE.includes(slide.kind);
  return (
    <section
      className="absolute inset-0 overflow-hidden"
      style={{ background: `linear-gradient(165deg, ${theme.bg} 10%, ${theme.bg2})`, color: theme.fg }}
      aria-hidden={!active}
    >
      <Backdrop theme={theme} />
      {marquee ? <Marquee text={marqueeText} theme={theme} className="bottom-[5%] rotate-[-4deg]" /> : null}
      <div
        className="relative h-full px-7"
        style={{
          paddingTop: "calc(env(safe-area-inset-top, 0px) + 5rem)",
          paddingBottom: `calc(env(safe-area-inset-bottom, 0px) + ${marquee ? "6rem" : "2.5rem"})`,
        }}
      >
        {active ? (
          <FitToScreen>
            <Content slide={slide} actions={actions} />
          </FitToScreen>
        ) : null}
      </div>
    </section>
  );
});
