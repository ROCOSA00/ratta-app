import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.hoisted(() => ({ calls: [] as { targets: unknown[]; payload: unknown }[] }));

vi.mock("@/lib/push/notify", () => ({
  sendPush: async (targets: unknown[], payload: unknown) => {
    push.calls.push({ targets, payload });
    return [];
  },
}));

import { POST } from "@/app/api/wrapped/route";

const target = { endpoint: "https://web.push.apple.com/abc", p256dh: "k", auth: "a" };
const AUTH = "Bearer clave-del-despertador";

function request(payload: unknown, auth?: string): Request {
  return new Request("https://ratta-app.vercel.app/api/wrapped", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(auth ? { Authorization: auth } : {}) },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
  });
}

beforeEach(() => {
  push.calls = [];
  vi.stubEnv("MOMENT_CRON_SECRET", "clave-del-despertador");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Aviso del Ratta Wrapped (/api/wrapped)", () => {
  it("el del año: «¡Ya está aquí!», a los dos móviles", async () => {
    const res = await POST(request({ targets: [target, target], kind: "year", year: 2026 }, AUTH));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ sent: 2, gone: 0 });
    expect(push.calls[0]?.payload).toEqual({
      title: "🎁 ¡Ya está aquí vuestro Ratta Wrapped 2026!",
      body: "Vuestro año juntos, en pantallas: palabras, emojis, premios y alguna sorpresa… 👀",
      url: "/wrapped",
      tag: "wrapped-2026",
    });
  });

  it("el del aniversario", async () => {
    await POST(request({ targets: [target], kind: "anniversary", year: 1 }, AUTH));
    expect(push.calls[0]?.payload).toMatchObject({
      title: "💞 ¡Feliz aniversario!",
      body: "Vuestro Ratta Wrapped del aniversario está listo: así fue vuestro primer año juntos 🎁",
      tag: "wrapped-aniversario-1",
    });
  });

  it("sin la clave o con cuerpos raros, no hace nada", async () => {
    expect((await POST(request({ targets: [target], kind: "year", year: 2026 }))).status).toBe(401);
    expect((await POST(request({ targets: [target], kind: "year", year: 2026 }, "Bearer otra"))).status).toBe(401);
    expect((await POST(request({ targets: [target], kind: "mes", year: 2026 }, AUTH))).status).toBe(400);
    expect((await POST(request({ targets: [target], kind: "year" }, AUTH))).status).toBe(400);
    expect((await POST(request("no es json", AUTH))).status).toBe(400);
    expect(push.calls).toHaveLength(0);
  });
});
