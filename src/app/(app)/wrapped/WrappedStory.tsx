"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Volume2, VolumeX, X } from "lucide-react";
import { SPOTIFY_PLAYLIST_ID } from "@/lib/couple";
import type { Slide } from "@/lib/wrapped/slides";
import { Soundtrack } from "@/lib/wrapped/soundtrack";
import { shareCard } from "@/lib/wrapped/share-card";
import { seenKey } from "@/lib/wrapped/seen";
import { SlideView } from "./SlideView";

const MUTED_KEY = "ratta:wrapped-muted";

/** Lo que dura cada pantalla (null = no pasa sola). */
function durationOf(slide: Slide, answered: boolean): number | null {
  switch (slide.kind) {
    case "intro":
    case "summary":
      return null;
    case "quiz":
      return answered ? 7500 : null;
    case "awards":
      return 4500 + slide.awards.length * 700;
    case "personality":
      return 10000;
    case "big":
      return 7000;
    default:
      return 8000;
  }
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Modo privado o almacenamiento bloqueado: no pasa nada.
  }
}

/**
 * Ratta Wrapped, al estilo del de Spotify: pantallas a pantalla completa
 * que pasan solas, con música. Se desliza con el dedo, se toca a la
 * derecha para seguir y a la izquierda para volver, y manteniendo pulsado
 * se para.
 */
export function WrappedStory({ slides, edition }: { slides: Slide[]; edition: string }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [muted, setMuted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sharing, setSharing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // Solo se sabe en el navegador (en el servidor no hay audio).
  const [canPlay, setCanPlay] = useState(false);

  const indexRef = useRef(0);
  const elapsed = useRef(0);
  const fillRef = useRef<HTMLSpanElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const music = useRef<Soundtrack | null>(null);
  const pointer = useRef<{ x: number; y: number; t: number; held: boolean; horizontal: boolean } | null>(null);
  const holdTimer = useRef<number | null>(null);

  const slide = slides[index] ?? slides[0]!;
  const intro = slides.find((s) => s.kind === "intro");
  const marqueeText = intro && intro.kind === "intro" ? `${intro.title} ✦ ${intro.couple}` : "Ratta Wrapped";
  const answered = answers[slide.id] !== undefined;

  useEffect(() => {
    indexRef.current = index;
    elapsed.current = 0;
  }, [index]);

  // Ya lo habéis visto (para no volver a enseñar el aviso de Inicio), y si
  // quitasteis el sonido la otra vez.
  useEffect(() => {
    writeStorage(seenKey(edition), "1");
    setMuted(readStorage(MUTED_KEY) === "1");
    setCanPlay(Soundtrack.supported());
  }, [edition]);

  // La música se para al salir, y se calla con la app en segundo plano.
  useEffect(() => {
    const onVisibility = () => {
      const isHidden = document.visibilityState === "hidden";
      setHidden(isHidden);
      if (isHidden) music.current?.suspend();
      else music.current?.resume();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      music.current?.stop();
      music.current = null;
    };
  }, []);

  const go = useCallback(
    (target: number) => {
      const next = Math.max(0, Math.min(slides.length - 1, target));
      if (next !== indexRef.current) setIndex(next);
    },
    [slides.length],
  );

  /** Primer toque: arranca la música (el navegador lo exige así). */
  const begin = useCallback(() => {
    if (!music.current && Soundtrack.supported()) {
      music.current = new Soundtrack();
      music.current.start(readStorage(MUTED_KEY) === "1");
    }
  }, []);

  const forward = useCallback(
    (fromTap: boolean) => {
      const current = slides[indexRef.current];
      if (!current) return;
      if (current.kind === "intro") begin();
      // Tocar en un quiz sin responder enseña la respuesta.
      if (fromTap && current.kind === "quiz" && answers[current.id] === undefined) {
        elapsed.current = 0;
        setAnswers((a) => ({ ...a, [current.id]: "?" }));
        return;
      }
      go(indexRef.current + 1);
    },
    [answers, begin, go, slides],
  );

  const back = useCallback(() => go(indexRef.current - 1), [go]);

  const close = useCallback(() => {
    music.current?.stop();
    music.current = null;
    router.push("/inicio");
  }, [router]);

  // Avance automático. La barra de progreso se mueve sin re-renderizar.
  useEffect(() => {
    const duration = durationOf(slide, answered);
    const fill = fillRef.current;
    if (duration === null) {
      if (fill) fill.style.transform = `scaleX(${slide.kind === "summary" ? 1 : 0})`;
      return;
    }
    if (held || dragging || hidden) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      elapsed.current += now - last;
      last = now;
      if (fill) fill.style.transform = `scaleX(${Math.min(1, elapsed.current / duration)})`;
      if (elapsed.current >= duration) {
        go(indexRef.current + 1);
        return;
      }
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [slide, answered, held, dragging, hidden, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") forward(true);
      if (e.key === "ArrowLeft") back();
      if (e.key === "Escape") close();
      if (e.key === " ") {
        e.preventDefault();
        setHeld((h) => !h);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [forward, back, close]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function clearHold() {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("[data-no-nav]")) return;
    pointer.current = { x: e.clientX, y: e.clientY, t: performance.now(), held: false, horizontal: false };
    clearHold();
    holdTimer.current = window.setTimeout(() => {
      if (pointer.current && !pointer.current.horizontal) {
        pointer.current.held = true;
        setHeld(true);
      }
    }, 220);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const p = pointer.current;
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (!p.horizontal && !p.held && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
      p.horizontal = true;
      clearHold();
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (p.horizontal) {
      const atEdge = (indexRef.current === 0 && dx > 0) || (indexRef.current === slides.length - 1 && dx < 0);
      setDrag(atEdge ? dx * 0.25 : dx);
    }
  }

  function endPointer(e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) {
    const p = pointer.current;
    pointer.current = null;
    clearHold();
    if (!p) return;
    const width = stageRef.current?.clientWidth ?? window.innerWidth;
    if (p.horizontal) {
      const dx = e.clientX - p.x;
      const fast = Math.abs(dx) / Math.max(1, performance.now() - p.t) > 0.5 && Math.abs(dx) > 30;
      setDragging(false);
      setDrag(0);
      if (cancelled) return;
      if (dx < -width * 0.18 || (fast && dx < 0)) forward(false);
      else if (dx > width * 0.18 || (fast && dx > 0)) back();
      return;
    }
    if (p.held) {
      setHeld(false);
      return;
    }
    if (cancelled) return;
    if (e.clientX < width * 0.3) back();
    else forward(true);
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    writeStorage(MUTED_KEY, next ? "1" : "0");
    if (music.current) music.current.setMuted(next);
    else if (!next) begin();
  }

  const share = useCallback(async () => {
    const summary = slides.find((s) => s.kind === "summary");
    if (!summary || summary.kind !== "summary") return;
    setSharing(true);
    try {
      const result = await shareCard(summary);
      if (result === "downloaded") setToast("¡Imagen guardada! 📸");
    } catch {
      setToast("No se ha podido crear la imagen 😕");
    } finally {
      setSharing(false);
    }
  }, [slides]);

  // Siempre el mismo objeto mientras no cambie nada: así, al arrastrar con
  // el dedo, las pantallas no se vuelven a pintar en cada movimiento.
  const slideId = slide.id;
  const answer = answers[slideId];
  const actions = useMemo(
    () => ({
      answer,
      onAnswer: (choice: string) => {
        elapsed.current = 0;
        setAnswers((a) => ({ ...a, [slideId]: choice }));
      },
      onStart: () => {
        begin();
        go(1);
      },
      onReplay: () => {
        setAnswers({});
        go(0);
      },
      onClose: close,
      onShare: () => void share(),
      sharing,
      playlistUrl: `https://open.spotify.com/playlist/${SPOTIFY_PLAYLIST_ID}`,
    }),
    [answer, slideId, begin, go, close, share, sharing],
  );

  const visible = [index - 1, index, index + 1].filter((i) => i >= 0 && i < slides.length);
  const { fg } = slide.theme;

  return (
    <div role="dialog" aria-label="Ratta Wrapped" className="fixed inset-0 z-[80] select-none overflow-hidden bg-black">
      <div
        ref={stageRef}
        className="absolute inset-0 touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endPointer(e, false)}
        onPointerCancel={(e) => endPointer(e, true)}
      >
        {visible.map((i) => {
          const s = slides[i]!;
          return (
            <div
              key={s.id}
              className="absolute inset-0 will-change-transform"
              style={{
                transform: `translate3d(calc(${(i - index) * 100}% + ${drag}px), 0, 0)`,
                transition: dragging ? "none" : "transform 460ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <SlideView
                slide={s}
                active={i === index}
                marqueeText={marqueeText}
                actions={actions}
              />
            </div>
          );
        })}
      </div>

      {/* Barras de progreso y botones, por encima de todo. */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 px-3 transition-colors duration-500"
        style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 0.6rem)", color: fg }}
      >
        <div className="flex gap-[3px]" aria-hidden>
          {slides.map((s, i) => (
            <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full" style={{ background: `${fg}40` }}>
              <span
                // Se monta de nuevo al cambiar de pantalla: la barra que se
                // movía a mano (sin React) vuelve a su sitio.
                key={i === index ? "now" : i < index ? "done" : "next"}
                ref={i === index ? fillRef : undefined}
                className="block h-full w-full origin-left rounded-full"
                style={{ background: fg, transform: `scaleX(${i < index ? 1 : 0})` }}
              />
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <p className="text-xs font-black uppercase tracking-[0.25em] opacity-90">
            Ratta Wrapped
            {held ? <span className="ml-2 normal-case tracking-normal opacity-80">· en pausa</span> : null}
          </p>
          <div className="pointer-events-auto flex gap-2" data-no-nav>
            {canPlay ? (
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Poner música" : "Quitar música"}
                className="flex h-9 w-9 items-center justify-center rounded-full"
                style={{ background: `${fg}26` }}
              >
                {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
              </button>
            ) : null}
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar"
              className="flex h-9 w-9 items-center justify-center rounded-full"
              style={{ background: `${fg}26` }}
            >
              <X size={18} />
            </button>
          </div>
        </div>
      </div>

      {toast ? (
        <p
          role="status"
          className="absolute inset-x-0 z-20 mx-auto w-max max-w-[90%] rounded-full bg-black/80 px-4 py-2 text-sm font-semibold text-white"
          style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 1.5rem)" }}
        >
          {toast}
        </p>
      ) : null}
    </div>
  );
}
