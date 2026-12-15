import { z } from "zod";
import { sendPush } from "@/lib/push/notify";
import { checkCronSecret, pushTargetsSchema } from "@/lib/push/cron-auth";
import { yearLabel } from "@/lib/wrapped/period";

// La llama wrapped_tick() en Supabase (ver supabase/setup/wrapped_aviso.sql)
// una sola vez por edición: «¡Ya está aquí vuestro Ratta Wrapped!». Igual
// que /api/momento: sin sesión, con la clave compartida, y solo avisa a
// los móviles que le pasan.

const bodySchema = z.object({
  targets: pushTargetsSchema,
  kind: z.enum(["year", "anniversary"]),
  year: z.number().int().min(1).max(3000),
});

export async function POST(request: Request): Promise<Response> {
  const denied = checkCronSecret(request);
  if (denied) return denied;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "invalid body" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "invalid body" }, { status: 400 });

  const { targets, kind, year } = parsed.data;
  const payload =
    kind === "year"
      ? {
          title: `🎁 ¡Ya está aquí vuestro Ratta Wrapped ${year}!`,
          body: "Vuestro año juntos, en pantallas: palabras, emojis, premios y alguna sorpresa… 👀",
          url: "/wrapped",
          tag: `wrapped-${year}`,
        }
      : {
          title: "💞 ¡Feliz aniversario!",
          body: `Vuestro Ratta Wrapped del aniversario está listo: así fue ${yearLabel(year)} juntos 🎁`,
          url: "/wrapped",
          tag: `wrapped-aniversario-${year}`,
        };
  const gone = await sendPush(targets, payload);
  return Response.json({ sent: targets.length - gone.length, gone: gone.length });
}
