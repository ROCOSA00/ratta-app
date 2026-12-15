import type { Slide } from "./slides";

type Summary = Extract<Slide, { kind: "summary" }>;

const W = 1080;
const H = 1920;
const FONT = '"Sora", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
const TITLE_FONT = '"Quicksand", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';

/** Recorta el texto con «…» para que quepa en `max` píxeles. */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut}…`;
}

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Dibuja la tarjeta del resumen (1080 × 1920, el tamaño de una historia). */
export function drawShareCard(canvas: HTMLCanvasElement, slide: Summary): void {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { theme } = slide;

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);
  blob(ctx, 980, 180, 620, "rgba(255, 63, 142, 0.55)");
  blob(ctx, 80, 1700, 700, "rgba(123, 47, 247, 0.55)");
  blob(ctx, 900, 1300, 420, "rgba(30, 215, 96, 0.28)");

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = theme.accent;
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText(slide.title.toUpperCase(), 90, 190);

  ctx.fillStyle = theme.fg;
  ctx.font = `700 108px ${TITLE_FONT}`;
  ctx.fillText(fit(ctx, slide.couple, W - 180), 90, 330);

  // Personalidad, en una píldora.
  ctx.font = `700 44px ${FONT}`;
  const pill = fit(ctx, slide.personality, W - 260);
  const pillWidth = ctx.measureText(pill).width + 80;
  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.roundRect(90, 400, pillWidth, 96, 48);
  ctx.fill();
  ctx.fillStyle = theme.bg;
  ctx.fillText(pill, 130, 464);

  // Palabras y emojis.
  const columns: [string, string[]][] = [
    ["Palabras top", slide.words],
    ["Emojis top", slide.emojis],
  ];
  columns.forEach(([label, items], col) => {
    const x = 90 + col * 470;
    ctx.fillStyle = theme.fg;
    ctx.globalAlpha = 0.7;
    ctx.font = `600 36px ${FONT}`;
    ctx.fillText(label, x, 640);
    ctx.globalAlpha = 1;
    items.forEach((item, i) => {
      ctx.font = `700 64px ${FONT}`;
      ctx.fillStyle = theme.accent;
      ctx.fillText(`${i + 1}`, x, 740 + i * 100);
      ctx.fillStyle = theme.fg;
      ctx.fillText(fit(ctx, item, 360), x + 60, 740 + i * 100);
    });
    if (items.length === 0) {
      ctx.font = `600 48px ${FONT}`;
      ctx.fillText("—", x, 740);
    }
  });

  // Los números.
  slide.stats.forEach((stat, i) => {
    const x = 90 + (i % 2) * 470;
    const y = 1140 + Math.floor(i / 2) * 250;
    ctx.fillStyle = theme.fg;
    ctx.globalAlpha = 0.7;
    ctx.font = `600 36px ${FONT}`;
    ctx.fillText(stat.label, x, y);
    ctx.globalAlpha = 1;
    ctx.font = `800 110px ${FONT}`;
    ctx.fillText(fit(ctx, stat.value, 420), x, y + 120);
  });

  ctx.fillStyle = theme.fg;
  ctx.font = `600 40px ${FONT}`;
  ctx.fillText(fit(ctx, slide.closing, W - 180), 90, 1720);
  ctx.globalAlpha = 0.6;
  ctx.font = `600 34px ${FONT}`;
  ctx.fillText("Ratta · nuestro pequeño mundo para dos", 90, 1800);
  ctx.globalAlpha = 1;
}

/**
 * Crea la imagen y la comparte (en el móvil sale el menú de compartir:
 * WhatsApp, Instagram…) o, si no se puede, la descarga.
 */
export async function shareCard(slide: Summary): Promise<"shared" | "downloaded" | "cancelled"> {
  const canvas = document.createElement("canvas");
  drawShareCard(canvas, slide);
  const blobData = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blobData) return "cancelled";
  const name = `${slide.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.png`;
  const file = new File([blobData], name, { type: "image/png" });

  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: slide.title });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(blobData);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  return "downloaded";
}
