"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { hasSeenNews, useTour } from "@/components/tour/Tour";
import { seenKey } from "@/lib/wrapped/seen";

const teasedKey = (edition: string) => `ratta:wrapped-teased:${edition}`;

// Después de la pantalla de carga (y del popup de novedades, si sale).
const DELAY_MS = 1800;

/**
 * La primera vez que entráis en temporada de Wrapped: una ventana a
 * pantalla completa con «¡Ya está aquí!». Sale una sola vez por edición
 * (en cada móvil), y nunca si ya lo habéis visto.
 */
export function WrappedTeaser({ edition, title, subtitle }: { edition: string; title: string; subtitle: string }) {
  const [open, setOpen] = useState(false);
  const { active } = useTour();

  useEffect(() => {
    try {
      const storage = window.localStorage;
      if (storage.getItem(seenKey(edition)) || storage.getItem(teasedKey(edition))) return;
    } catch {
      return;
    }
    // Si está saliendo el popup de novedades, mejor otro día.
    if (!hasSeenNews()) return;
    const timer = window.setTimeout(() => setOpen(true), DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [edition]);

  if (!open || active) return null;

  function dismiss() {
    try {
      window.localStorage.setItem(teasedKey(edition), "1");
    } catch {
      // Sin almacenamiento: no pasa nada.
    }
    setOpen(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wrapped-teaser-title"
      className="fixed inset-0 z-[75] flex items-center justify-center p-5"
      style={{ background: "rgba(10, 4, 8, 0.7)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
    >
      <div
        className="news-pop relative w-full max-w-sm overflow-hidden rounded-[2rem] p-7 text-white shadow-2xl"
        style={{ background: "linear-gradient(165deg, #140a2e 10%, #3b0f6b 60%, #7b2ff7)" }}
      >
        {Array.from({ length: 16 }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className="wr-twinkle absolute text-xs"
            style={{
              left: `${(i * 37) % 100}%`,
              top: `${(i * 53 + 7) % 100}%`,
              color: i % 3 === 0 ? "#ff4fa3" : "#ffffff",
              "--d": `${(i * 170) % 2400}ms`,
            } as CSSProperties}
          >
            ✦
          </span>
        ))}
        <span
          aria-hidden
          className="wr-float absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-50 blur-3xl"
          style={{ background: "#ff4fa3" }}
        />
        <div className="relative">
          <span className="news-gift inline-block text-6xl drop-shadow-lg">🎁</span>
          <p className="mt-4 text-xs font-black uppercase tracking-[0.3em]" style={{ color: "#ff4fa3" }}>
            ¡Ya está aquí!
          </p>
          <h2 id="wrapped-teaser-title" className="mt-1 text-5xl font-black leading-[0.9] tracking-tight">
            {title.replace(" · ", " ").split(" ").map((word, i) => (
              <span key={i} className="block">
                {word}
              </span>
            ))}
          </h2>
          <p className="mt-4 text-base font-semibold leading-snug opacity-95">{subtitle}</p>
          <Link
            href="/wrapped"
            onClick={dismiss}
            className="wr-pulse mt-6 flex w-full items-center justify-center rounded-full px-6 py-4 text-lg font-black"
            style={{ background: "#ff4fa3", color: "#140a2e" }}
          >
            ▶ ¡Verlo ya!
          </Link>
          <button
            type="button"
            onClick={dismiss}
            className="mt-2 w-full rounded-full px-4 py-2.5 text-sm font-semibold opacity-80"
          >
            Luego (lo tenéis aquí en Inicio)
          </button>
        </div>
      </div>
    </div>
  );
}
