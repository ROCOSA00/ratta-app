# Supabase — migraciones

Esquema versionado en `supabase/migrations/`. Nunca se toca el esquema
a mano desde el panel de Supabase: cualquier cambio se hace como una
nueva migración, para poder reconstruir la base de datos desde el
repositorio.

## Aplicar las migraciones al proyecto real

Con el [CLI de Supabase](https://supabase.com/docs/guides/cli):

```bash
npx supabase login
npx supabase link --project-ref evmyyhjtycxdybdbmyjp
npx supabase db push
```

`link` pedirá la contraseña de la base de datos (Project Settings >
Database > Connection string, no la anon key). Alternativa sin CLI:
pegar el contenido de cada fichero, en orden, en el **SQL Editor** del
panel de Supabase.

## Ratta Wrapped al estilo Spotify — ✅ ya aplicada

`20261010100000_wrapped.sql`. Aplicar en el SQL Editor antes de publicar
el código que la usa.

- `wrapped_chat_stats(espacio, desde, hasta)`: las cuentas del chat para
  el Wrapped (mensajes, fotos, «te quiero», risas y madrugadas de cada
  uno, mensajes por hora, racha, día más intenso, palabras, emojis y el
  primer mensaje). Se ejecuta con tus permisos: la RLS de `messages` se
  aplica igual, y a quien no es del espacio le devuelve `null`.
- `wrapped_announcements` + `wrapped_tick()`: el aviso «¡Ya está aquí
  vuestro Ratta Wrapped!», una sola vez por espacio y edición («2026»,
  «aniversario-1»…), de 10:00 a 22:59 de Madrid, en diciembre y enero y
  la semana del aniversario. Usa la clave de Vault del Momento Ratta.

**Después de publicar la app**, ejecutar una vez
`setup/wrapped_aviso.sql` (programa `wrapped_tick()` cada hora). Si se
hace antes, el aviso llegaría a una app sin `/api/wrapped` y se perdería.

Validada en Postgres 16 local:

| Caso | Resultado |
|---|---|
| Cuentas del chat (te quiero, risas, racha, palabras, emojis…) | correctas |
| «Estaquiero» no cuenta como «te quiero» | correcto |
| Pedir las de otro espacio | `null` |
| Escribir en `wrapped_announcements` a mano | RLS lo rechaza |
| `wrapped_tick()` sin la clave de Vault | no manda nada |
| `wrapped_tick()` en diciembre, dos veces | un aviso por espacio, solo la primera |
| Llamar a `wrapped_tick()` desde la app | permiso denegado |

## Fotos de un día del calendario — ✅ ya aplicada

`20261009100000_day_photos.sql`. Aplicar en el SQL Editor antes de
publicar el código que la usa.

- `day_photos`: fotos de un día sin plan («porque sí»), con nota opcional.
  Usan el almacén privado `event-photos` (carpeta `<space_id>/`), que ya
  tiene sus reglas. Los dos las ven y las quitan; subirlas, a tu nombre y
  de hoy o de días pasados.
- Las preguntas del día no necesitan nada nuevo: ya se guardaban por día
  (`question_rounds.round_date`). El calendario las enseña con la misma
  regla de siempre (la respuesta de tu pareja, solo si respondiste tú).

Validada en Postgres 16 local:

| Caso | Resultado |
|---|---|
| Foto de un día pasado, a tu nombre | permitido |
| Foto de mañana / a nombre de tu pareja | RLS lo rechaza |
| Ruta fuera de vuestra carpeta | rechazado por el `CHECK` |
| Tu pareja la quita | permitido |
| Persona de fuera la ve o la quita | 0 filas |

## Mascotas (Kofi 🐱) — ✅ ya aplicada

`20261008100000_pets.sql`. Aplicar en el SQL Editor antes de publicar el
código que la usa.

- `pets`: ficha (nombre, emoji, nacimiento, llegada a casa, foto). Crea a
  Kofi (nacido el 15 de agosto de 2026).
- `pet_weights` (un peso por día, nunca en el futuro), `pet_events`
  (vacuna, desparasitación, veterinario, primera vez, nota) y
  `pet_photos` (álbum). Todo por espacio, los dos ven y tocan todo; lo
  nuevo, siempre a tu nombre.
- Almacén privado `pets` (`<space_id>/<uuid>.jpg`).
- En el calendario: «🎂 Cumpleaños de Kofi», cada 15 de agosto desde 2027,
  todo el día y con aviso la noche antes.

Validada en Postgres 16 local:

| Caso | Resultado |
|---|---|
| Kofi y su cumpleaños creados | sí (cada año, con aviso) |
| Llegada a casa antes de nacer | rechazado por el `CHECK` |
| Peso hoy / en el futuro / a nombre de tu pareja | permitido / RLS lo rechaza / RLS lo rechaza |
| Tipo de diario inventado | rechazado por el `CHECK` |
| Foto del álbum en vuestra carpeta | permitido |
| Persona de fuera ve, cambia o crea mascotas | 0 filas / 0 filas / RLS lo rechaza |

## Reto de las uñas: tu pareja también apunta — ✅ ya aplicada

`20261007100000_nail_bites_partner.sql`. Aplicar en el SQL Editor antes
de publicar el código que la usa.

- `nail_bites.reported_by`: quién apuntó cada día.
- Las políticas de insertar, cambiar y borrar mordiscos ya no exigen ser
  el dueño del reto: vale cualquiera de vuestro espacio, siempre a su
  propio nombre (`reported_by = auth.uid()`), en un reto que exista,
  desde que empezó y nunca en el futuro. Empezar o cambiar el reto sigue
  siendo solo de cada uno.

Validada en Postgres 16 local, encima de la anterior:

| Caso | Resultado |
|---|---|
| Giselz apunta hoy en el reto de Rokito | permitido |
| …a nombre de otro / en un reto que no existe / antes de empezar | RLS lo rechaza |
| Giselz cambia el inicio del reto de Rokito | RLS lo rechaza |
| Giselz corrige el día; luego lo corrige Rokito | permitido (queda a nombre del último) |
| Persona de fuera apunta o borra | RLS lo rechaza / 0 filas |
| Giselz borra un día de Rokito | permitido |

## Reto de las uñas — ✅ ya aplicada

`20261006100000_nail_challenge.sql`. Aplicar en el SQL Editor antes de
publicar el código que la usa.

- `nail_challenges`: el día en que empieza el reto de cada persona (no en
  el futuro).
- `nail_bites`: los días con mordiscos y cuántas veces (1 a 50), con nota
  opcional. Solo dentro de tu reto: desde que empezó y hasta hoy.
- Los dos ven el reto del otro (para animarse); cada uno solo toca el suyo.

Validada en Postgres 16 local:

| Caso | Resultado |
|---|---|
| Empezar tu reto / el de tu pareja / en el futuro | permitido / RLS lo rechaza / RLS lo rechaza |
| Apuntar ayer, y volver a apuntarlo (upsert) | permitido; se actualiza la cifra |
| Antes de empezar / mañana / 0 veces | RLS lo rechaza / RLS lo rechaza / `CHECK` |
| Tu pareja ve tu reto y tus días | sí |
| Tu pareja apunta, cambia o borra tus días | RLS lo rechaza / 0 filas / 0 filas |
| Persona de fuera | 0 filas |

## Lista de deseos — ✅ ya aplicada

`20261005100000_wishes.sql`. Aplicar en el SQL Editor antes de publicar
el código que la usa.

- `wishes`: título, categoría (`lugar`, `plan`, `peli`, `comida`,
  `otro`), nota opcional, y cuándo y quién lo tachó. Los dos ven, añaden,
  tachan y borran los de su espacio. Solo se pueden cambiar título,
  categoría, nota y el tachado (permiso por columna); tacharlo, solo a tu
  nombre.

Validada en Postgres 16 local:

| Caso | Resultado |
|---|---|
| Añadir a tu nombre / a nombre de tu pareja / ya tachado | permitido / RLS lo rechaza / RLS lo rechaza |
| Categoría inventada | rechazado por el `CHECK` |
| Tacharlo tu pareja / a tu nombre siendo tu pareja | permitido / RLS lo rechaza |
| Cambiar el autor | permiso denegado |
| Fecha sin quién (o al revés) | rechazado por el `CHECK` |
| Destachar | permitido |
| Persona de fuera ve, cambia o borra | 0 filas |

## Chat: responder y reacciones — ✅ ya aplicada

`20261004100000_chat_reactions_replies.sql`. Aplicar en el SQL Editor
antes de publicar el código que la usa.

- `messages.reply_to`: el mensaje al que se responde. La política de
  insertar exige que sea de vuestro mismo espacio; si se borra el
  original, la respuesta se queda sin cita (`on delete set null`).
- `message_reactions`: una reacción por persona y mensaje, de una lista
  fija de emojis. Quitarla es poner `emoji = null` (así en tiempo real
  solo hay inserciones y cambios, que se filtran por espacio). Se cambia
  con `react_to_message()` (permisos de quien llama). Añadida a
  `supabase_realtime`.

Validada en Postgres 16 local, encima de las anteriores:

| Caso | Resultado |
|---|---|
| Responder a un mensaje de tu espacio / de otro espacio | permitido / RLS lo rechaza |
| Reaccionar, cambiar y quitar la reacción | una sola fila, `emoji` null al quitarla |
| Emoji fuera de la lista | rechazado por el `CHECK` |
| Reaccionar a un mensaje de otro espacio | no se guarda nada |
| Poner una reacción a nombre de tu pareja | RLS lo rechaza |
| Persona de fuera ve reacciones | 0 filas |
| Borrar el mensaje original | la respuesta pierde la cita; sus reacciones se borran |

## Cápsula del tiempo — ✅ ya aplicada

`20261003100000_time_capsules.sql`. Aplicar en el SQL Editor antes de
publicar el código que la usa. **No hay que programar nada nuevo** en
pg_cron: `event_reminders_tick()` (ya programada cada hora) llama ahora
también a `capsule_tick()`.

- `capsules`: quién la escribió, cuándo se abre (de mañana a 10 años
  vista), una pista opcional, y cuándo se avisó y se abrió. La ven los dos.
- `capsule_contents`: título, carta y foto. **La RLS solo deja leerla a
  quien la escribió o a partir del día de apertura**; la foto (almacén
  privado `capsules`) igual. El bloqueo no depende de la app.
- `create_capsule()` crea las dos filas de una vez (con la RLS de quien
  llama). `open_capsule()` apunta la primera vez que la abre quien la
  recibe (para avisar a quien la escribió). Nadie puede cambiar la fecha.
- `capsule_tick()`: el día de apertura, desde las 9:00 de Madrid, avisa
  una vez a quien la recibe por `/api/capsulas` (sin el contenido).

Validada en Postgres 16 local, encima de las anteriores:

| Caso | Resultado |
|---|---|
| Escribir para mañana / para 2027 | permitido |
| Para hoy, para dentro de 14 años, foto de otra carpeta | rechazado |
| Tu pareja ve la cápsula y la pista / el contenido | sí / 0 filas |
| Tu pareja abre una cerrada / la borra / cambia la fecha | no / 0 filas / 0 filas |
| Llega el día: tu pareja la lee | sí; `open_capsule` true la 1.ª vez, false después |
| Quien la escribió la "abre" | false (no cuenta) |
| Foto de una carta cerrada vista por tu pareja / por ti | 0 / 1 |
| Aviso a las 8:59 / a las 9:00 dos veces | nada / una llamada, solo al móvil de quien la recibe |
| Persona de fuera | 0 cápsulas, 0 contenidos |

## Editar planes y saltar una vez — ✅ ya aplicada

`20261002100000_event_edit_skip.sql`. Aplicar en el SQL Editor antes de
publicar el código que la usa.

- `events.skipped_days`: los días sueltos en que un plan que se repite no
  toca («Esta vez no»; máximo 500). El aviso del día antes
  (`event_reminders_tick()`, misma función con una condición más) se los
  salta.
- `event_photos`: ahora se puede cambiar **solo** la columna `occurrence`
  (permiso por columna) y solo a un día en que el plan toca. Sirve para
  que, al cambiar de día un plan suelto, sus fotos se vayan con él.

Validada en Postgres 16 local, encima de la anterior:

| Caso | Resultado |
|---|---|
| Aviso la noche antes de un sábado saltado | no se manda |
| Aviso la semana siguiente | se manda |
| Más de 500 días saltados | rechazado por el `CHECK` |
| Mover un plan suelto y luego su foto al nuevo día | permitido |
| Poner la foto en un día que no toca | RLS lo rechaza |
| Cambiar quién subió una foto | permiso denegado |

## Planes que se repiten + aviso el día antes + vuestro día 6 — ✅ ya aplicada y en marcha

`20261001100000_event_recurrence_reminders.sql` + la puesta en marcha de
`setup/recordatorios_planes.sql` (que **no** es una migración: programa
el aviso con `cron.schedule('recordatorios-planes', ...)`).

- `events` gana `recurrence` (`none`, `weekly`, `biweekly`, `monthly`,
  `yearly`), `recurrence_until` (último día, opcional) y
  `remind_day_before`. Se guarda una sola fila por plan; la app calcula
  las demás veces (`src/lib/events/recurrence.ts`) y la base de datos
  tiene la misma regla en `event_occurs_on()`.
- `event_photos` gana `occurrence` (de qué vez del plan es cada foto; las
  que ya había toman el día de su plan). La política de insertar exige
  ahora que ese día de verdad toque el plan.
- `event_reminders_tick()` (pg_cron, cada hora): a partir de las 20:00 de
  Madrid, una vez por noche y espacio (`event_reminder_runs`), manda a
  `https://ratta-app.vercel.app/api/recordatorios` los planes de mañana
  con el aviso activado. Misma clave de Vault que el Momento Ratta.
- Crea el plan «DÍA CON EL AMOR DE MI VIDA»: todo el día, cada día 6
  desde el 6 de marzo de 2026, con aviso, `color = 'love'`.

Pasos:

1. SQL Editor: ejecutar la migración.
2. Publicar la app (merge) y esperar a que Vercel ponga **Ready**.
3. SQL Editor: ejecutar `setup/recordatorios_planes.sql`.

Validada en Postgres 16 local, con todas las migraciones anteriores y
datos de antes (un plan con foto):

| Caso | Resultado |
|---|---|
| Foto de antes | `occurrence` = día del plan en Madrid |
| Día 6 de cada mes | creado una vez; toca el 6 oct 2026 y el 6 feb 2027, no el 7 |
| `recurrence` inventada / fin antes del primer día | rechazado por el `CHECK` |
| Aviso a las 19:59 | no hace nada |
| Aviso a las 20:00, otra vez esa noche y a las 21:00 | una sola llamada, con los dos móviles |
| Yoga cada sábado 10:00 hasta el 17 oct | avisa el 9 oct; el 23 oct ya no |
| Día 6 + una cena ese día | una llamada con los dos, el de todo el día primero |
| Foto en un sábado del yoga / en un domingo / tras el fin | permitido / RLS lo rechaza / RLS lo rechaza |
| Quitar el aviso a un plan de tu espacio | permitido |
| `event_reminders_tick()` llamada por un usuario | permiso denegado |

## Estado de ánimo en el perfil — ✅ ya aplicada

`20260930100000_profile_status.sql`. Aplicada en producción antes de
publicar el código que la usa.

- Tres columnas nuevas en `profiles`: `status_key`, `status_note` (≤ 60
  caracteres) y `status_updated_at`. La lista de estados válidos la
  comprueba el servidor (`src/lib/status/options.ts`); la base de datos
  limita además el formato de la key.
- Las políticas de `profiles` no cambian: solo editas tu fila y solo ves
  la tuya y la de tu pareja.

Validada en Postgres 16 local, con todas las migraciones anteriores:

| Caso | Resultado |
|---|---|
| Poner tu estado / tu pareja lo ve | permitido / lo ve |
| Cambiar el estado de tu pareja | 0 filas |
| Key con formato raro / nota de 61 caracteres | rechazado por el `CHECK` |
| Persona de fuera ve tu estado | 0 filas |

## Mensajes sin leer del chat — ✅ ya aplicada

`20260929100000_chat_reads.sql`. Aplicada en producción antes de
publicar el código que la usa.

- Tabla `chat_reads`: hasta cuándo ha leído cada persona el chat de su
  espacio. Cada uno solo ve y toca la suya.
- `mark_chat_read()` la pone a "ahora" (reloj de la base de datos) y
  `unread_chat_count()` cuenta los mensajes de tu pareja posteriores.
  Las dos son `SECURITY INVOKER`: se aplica la RLS de quien llama, así
  que solo cuentan mensajes de tu espacio. Revocadas para `anon`.
- Al aplicarla, los que ya estáis dentro empezáis con todo leído.

Validada en Postgres 16 local, con todas las migraciones anteriores:

| Caso | Resultado |
|---|---|
| Sin leer: 3 de tu pareja (no cuentan los tuyos ni los ya leídos) | 3 |
| Tu pareja: 1 tuyo sin leer | 1 |
| Abrir el chat / llega otro después | 0 / 1 |
| Leer no cambia la marca de tu pareja | 0 cambiadas |
| Sin marca todavía | 0 |
| Ver marcas / cambiar o crear la de tu pareja | solo la tuya / 0 / rechazado |
| Persona de fuera: contar vuestro chat / marcar leído en él | 0 / rechazado |
| Sin sesión (`anon`) | permiso denegado |

## Flappy Rata (puntuaciones de juegos) — ✅ ya aplicada

`20260928100000_game_scores.sql`. Aplicada en producción antes de
publicar el código que la usa.

- Tabla `game_days`: una fila por persona, juego y **día** (Madrid) con
  la mejor puntuación y el número de partidas. Los dos ven las de ambos.
- Nadie escribe directamente: solo `record_game_score()` (`SECURITY
  DEFINER`, revocada para `anon`), que guarda a nombre de quien tiene la
  sesión, en su espacio, para un juego conocido y con una puntuación
  entre 0 y 10000. Devuelve los récords anteriores (el tuyo y el de tu
  pareja) para que la app sepa si le has quitado el récord.
- Las puntuaciones las calcula el propio móvil (es un juego): alguien con
  conocimientos podría mandar una inventada, pero solo a su nombre y
  dentro de esos límites. Para un juego entre vosotros dos, suficiente.

Validada en Postgres 16 local, con todas las migraciones anteriores:

| Caso | Resultado |
|---|---|
| Primera partida | devuelve tu récord previo (0) y el de tu pareja |
| 3 partidas el mismo día (8, 20, 5) | mejor 20, 3 partidas |
| Récord de la pareja | no cuenta el de alguien de otro espacio |
| Tu pareja ve el ranking | las filas de los dos |
| Puntuación negativa o > 10000 / juego desconocido | rechazado por la función |
| Persona de fuera: jugar en vuestro espacio / ver el ranking | rechazado / 0 filas |
| Escribir, cambiar o borrar récords a mano | rechazado por RLS / 0 filas |
| Sin sesión (`anon`) | permiso denegado |

## Momento Ratta — ✅ ya aplicada y en marcha

`20260927100000_momento_ratta.sql` + la puesta en marcha de
`setup/momento_despertador.sql` (que **no** es una migración: crea una
clave propia de esta instalación y programa el despertador).
Aplicada en producción: extensiones activadas, clave creada en Vault y
copiada a `MOMENT_CRON_SECRET` en Vercel, y despertador programado
(`cron.schedule('momento-ratta', ...)`).

**Cómo funciona.** `moment_tick()` se ejecuta cada minuto con `pg_cron`.
La primera vez de cada día elige para cada espacio una hora al azar entre
las 10:00 y las 22:00 (Madrid) y la guarda en `moment_days`. Cuando llega,
marca `notified_at` y llama por HTTP (`pg_net`) a
`https://ratta-app.vercel.app/api/momento` con la clave de Vault
`moment_cron_secret`, pasándole los móviles suscritos de ese espacio; la
app (que tiene la clave VAPID) manda las notificaciones. Si el
despertador estuvo parado más de 2 horas, ese día se salta.

**Reglas (en la base de datos, no solo en la app):**
- La hora del día no se puede ver hasta que suena.
- Solo se sube el Momento de hoy, solo después de que suene, uno por
  persona y día. El retraso (`late_seconds`, más allá de los 10 min) lo
  calcula un trigger con el reloj de la base de datos: no se puede falsear.
- **Regla BeReal:** la foto de tu pareja de un día (fila y fichero) solo
  se ve si ya subiste la tuya o si ese día ya terminó.
  `moment_posters()` dice quién ha subido sin enseñar la foto.
- `moment_tick()` no la puede llamar nadie más (ni usuarios ni `anon`).
- Almacén privado `moments`; `/api/momento` solo acepta la clave correcta
  (comparación en tiempo constante) y destinos `https://`.

**Puesta en marcha (en este orden):**
1. Supabase → **Database → Extensions**: activar `pg_cron` y `pg_net`.
2. SQL Editor: ejecutar la migración `20260927100000_momento_ratta.sql`.
3. SQL Editor: ejecutar los pasos 1 y 2 de `setup/momento_despertador.sql`
   y copiar la clave que sale.
4. Vercel → Settings → Environment Variables: `MOMENT_CRON_SECRET` = esa
   clave. Luego fusionar la PR (el despliegue ya la incluye).
5. Con la app nueva publicada: ejecutar el paso 3 (`cron.schedule`).

Validada en Postgres 16 local, con todas las migraciones anteriores y
con imitaciones de Vault y `pg_net` que apuntan cada llamada:

| Caso | Resultado |
|---|---|
| Hora elegida (5000 sorteos) | siempre entre 10:00 y 22:00 de Madrid |
| Antes de la hora | no suena |
| Llega la hora | 1 llamada con los 2 móviles de la pareja y la clave |
| 4 ejecuciones más | sigue siendo 1 llamada |
| Otro espacio | su propia llamada, con sus móviles |
| Despertador parado más de 2 h | ese día se salta |
| Sin clave en Vault | cuenta como sonado, no llama |
| Usuario / `anon` llaman a `moment_tick()` | permiso denegado |
| Ver la hora antes de que suene / después | 0 / 1 filas |
| Subir antes de que suene / para otro día | rechazado por el trigger |
| A tiempo (2 min) / tarde (25 min) | retraso 0 / 900 s |
| Poner `late_seconds = 0` a mano | se recalcula igual (900) |
| Subir a nombre de tu pareja / dos el mismo día | rechazado (RLS / única) |
| Pareja sin subir la suya: ver tu foto / ver que subiste | 0 filas / sí |
| Pareja tras subir la suya | ve las 2 |
| Fichero de tu pareja antes / después de subir la tuya | 0 / visible |
| Tu propio fichero recién subido | visible |
| Día ya terminado sin subir | se ven |
| Persona de fuera: días / fotos / quién subió / subir | 0 / 0 / 0 / rechazado |
| Borrar la foto de tu pareja / la tuya | 0 / 1 |
| Escribir en `moment_days` a mano | rechazado por RLS |

## Fotos de los planes — ✅ ya aplicada

`20260926100000_event_photos.sql`. Aplicada en producción antes de
publicar el código que la usa.

- Tabla `event_photos` (varias fotos por plan). Un `CHECK` exige que la
  ruta esté en la carpeta del mismo espacio, y la política de `INSERT`
  exige que el plan (`event_id`) sea de ese mismo espacio: nadie puede
  colgar fotos en un plan ajeno. Se borran en cascada con el plan.
- Cualquiera de los dos puede quitar fotos de un plan (igual que puede
  borrar el plan entero). Almacén **privado** `event-photos` (5 MB,
  JPEG), con enlaces firmados de 1 hora.
- "Solo a partir del día del plan" lo comprueba la app (no es una regla
  de seguridad).

Validada en Postgres 16 local, con todas las migraciones anteriores:

| Caso | Resultado |
|---|---|
| Añadir foto a un plan vuestro | permitido |
| Foto en un plan de otro espacio / a nombre de tu pareja | rechazado por RLS |
| Ruta en la carpeta de otro espacio | rechazado por el `CHECK` |
| Persona de fuera: añadir (en vuestro espacio o en el suyo con vuestro plan) | rechazado por RLS |
| Ver fotos: tu pareja / persona de fuera | 1 / 0 |
| Quitar foto: tu pareja / persona de fuera | 1 / 0 borradas |
| Borrar el plan | sus fotos se borran en cascada |
| Almacén: tu pareja ve y borra / persona de fuera ve, sube o borra | sí / 0, rechazado, 0 |

## Juego de los corazones — ✅ ya aplicada

`20260925120000_hearts_game.sql`. Aplicada en producción antes de
publicar el código que la usa.

- Tabla `heart_taps`: una fila por persona y **día** (hora de Madrid)
  con el total de ese día, no una por toque. Los dos miembros del
  espacio ven las filas de ambos (es un ranking).
- **Nadie escribe directamente** en la tabla (no hay políticas de
  INSERT/UPDATE/DELETE). Solo se suma con `add_hearts(p_space_id,
  p_count)` (`SECURITY DEFINER`, revocada para `anon`), que siempre
  suma a quien tiene la sesión, exige ser miembro del espacio y acepta
  entre 1 y 300 corazones por llamada (la app agrupa los toques).
- Devuelve `true` solo si llevabas 10 minutos o más sin mandar: así la
  app avisa a tu pareja al empezar una racha, no en cada paquete.

Validada en Postgres 16 local, con todas las migraciones anteriores:

| Caso | Resultado |
|---|---|
| Primer paquete (37) | suma 37, avisar = true |
| Segundo paquete seguido (20) | suma 57, avisar = false |
| Tras 1 hora sin mandar | suma al día de hoy, avisar = true |
| Tu pareja ve el ranking | filas de los dos |
| 0, 301 o un número negativo | rechazado por la función |
| Persona de fuera: sumar / ver el ranking | rechazado / 0 filas |
| Escribir directo en la tabla | rechazado por RLS |
| Cambiar o borrar los corazones de tu pareja | 0 filas |
| Sin sesión (`anon`) llama a `add_hearts` | permiso denegado |

## Fotos en el chat — ✅ ya aplicada

`20260925100000_chat_photos.sql`. Aplicada en producción antes de
publicar el código que la usa.

- `messages.image_path`: ruta de la foto en el almacén privado `chat`.
  Un `CHECK` exige que esté en la carpeta del **mismo espacio** que el
  mensaje (`<space_id>/<uuid>.jpg`), así que nadie puede enlazar en su
  mensaje una foto de otro espacio.
- El texto puede ir vacío solo si el mensaje lleva foto (sigue siendo
  máximo 2000 caracteres). Los mensajes antiguos siguen siendo válidos.
- Almacén `chat` **privado** (5 MB, solo JPEG), con las mismas reglas
  que `memories`: ver y subir solo en la carpeta de tu espacio, borrar
  solo tus propias fotos. Se ven con enlaces firmados de 1 hora.

Validada en Postgres 16 local, con todas las migraciones anteriores,
como Rokito, Giselz y una persona de otro espacio:

| Caso | Resultado |
|---|---|
| Foto con texto / foto sin texto | permitido / permitido |
| Mensaje vacío sin foto | rechazado por `messages_body_check` |
| Texto de 2001 caracteres con foto | rechazado por `messages_body_check` |
| Foto de otro espacio o ruta con `../` | rechazado por `messages_image_path_check` |
| Escribir como tu pareja / persona de fuera escribe | rechazado por RLS |
| Persona de fuera: leer vuestros mensajes | 0 filas |
| Tu pareja ve tu foto en el almacén | 1 visible |
| Persona de fuera: ver / subir en vuestra carpeta | 0 visibles / rechazado por RLS |
| Tu pareja borra tu foto / borras la tuya | 0 borradas / 1 borrada |

## Chat + notificaciones — ✅ ya aplicada

`20260924140000_chat_and_push.sql`. Aplicada en producción antes de
publicar el código que la usa, junto con `VAPID_PRIVATE_KEY` en Vercel.

- Tabla `messages` (chat) añadida a la publicación `supabase_realtime`:
  Supabase Realtime solo emite a cada persona los cambios que su RLS de
  `SELECT` le deja ver. Nadie edita mensajes; cada uno borra los suyos.
- Tabla `push_subscriptions` (una fila por dispositivo). Directamente,
  cada uno solo ve y borra las suyas. Tres funciones `SECURITY DEFINER`
  (solo para usuarios con sesión, revocadas para `anon`):
  `save_push_subscription` (si el mismo móvil ya estaba suscrito con la
  otra cuenta, pasa a quien tiene la sesión ahora),
  `partner_push_subscriptions` (solo las de quien comparte espacio
  contigo, nunca las tuyas ni las de nadie más) y
  `forget_partner_push_subscription` (limpia las caducadas).
- Esos datos no bastan para mandar notificaciones: hace falta la clave
  privada VAPID, que solo está en la variable `VAPID_PRIVATE_KEY` de
  Vercel.

Validada en Postgres 16 local (con un stub de la publicación
`supabase_realtime`), como Rokito, una persona de otro espacio y un
usuario sin sesión:

| Caso | Resultado |
|---|---|
| Leer / escribir en vuestro chat | 1 fila / permitido |
| Escribir como tu pareja | rechazado por RLS |
| Mensaje vacío | rechazado por la restricción `check` |
| Borrar o editar un mensaje de tu pareja | 0 filas |
| Ver suscripciones directamente | solo las tuyas |
| Destinos para avisar a la pareja | solo los de tu pareja |
| Borrar la suscripción de alguien de fuera | no la toca |
| Endpoint que no es `https://` | rechazado |
| Persona de fuera: leer chat / obtener destinos / escribir | 0 / ninguno / rechazado |
| Sin sesión (`anon`) llama a las funciones | permiso denegado |

## Portada del perfil + Recuerdos — ✅ ya aplicada

`20260924120000_profile_cover_and_memories.sql`. Aplicada en producción
antes de publicar el código que la usa (el Perfil lee `cover_url` y
Recuerdos usa la tabla y el bucket nuevos).

- `profiles.cover_url`: la foto de portada. La imagen va al bucket
  `avatars` (`<uuid>/cover`), que ya solo deja escribir en tu carpeta.
- Tabla `memories` + bucket **privado** `memories` (`<space_id>/<uuid>.jpg`):
  las fotos solo se ven con enlaces firmados y temporales que genera la
  app, nunca con una URL pública. Los dos veis todo; cada uno solo
  edita/borra lo que ha subido. La tabla además exige que la ruta de la
  foto esté en la carpeta de su propio espacio.
- `is_space_member_folder(text)`: como `is_space_member()` pero
  comparando como texto, para que una ruta con una carpeta que no es un
  uuid simplemente no coincida en vez de dar error.

Validada en Postgres 16 local con un *stub* de Supabase Storage
(`storage.buckets`, `storage.objects` con `owner_id`,
`storage.foldername()`), como Rokito, Giselz y una tercera persona de
otro espacio, cada caso en su propia transacción:

| Caso | Resultado |
|---|---|
| Subir foto a vuestra carpeta | permitido |
| Subir a la carpeta de otro espacio / a una ruta basura | rechazado (sin error de tipos) |
| Giselz ve la foto de Rokito | 1 fila |
| Giselz borra la foto / el recuerdo de Rokito | 0 filas |
| Giselz edita el pie de foto de Rokito | 0 filas |
| Rokito borra su propia foto / edita su pie | 1 fila |
| Crear un recuerdo a nombre de la pareja | rechazado por RLS |
| Recuerdo con ruta de otro espacio | rechazado por la restricción `check` |
| Persona de fuera ve fotos o recuerdos | 0 filas |
| Cambiar tu portada / la de tu pareja | 1 fila / 0 filas |

## El Trono, solo tus propios registros — ✅ ya aplicada

`20260924100000_poop_entries_own_only.sql`. Las políticas de `UPDATE`
y `DELETE` de `poop_entries` solo exigían ser miembro del espacio, así
que cualquiera de los dos podía borrar, editar o "regalar" registros
del otro llamando directamente a la API de Supabase (la app nunca lo
hacía, pero la base de datos lo permitía). Ahora además exigen
`user_id = auth.uid()`. Ver los registros de los dos no cambia (hace
falta para comparar estadísticas).

Validada en un Postgres 16 local, cada prueba en su propia transacción
y comparando antes/después con las mismas filas:

| Acción (como Rokito) | Antes | Después |
|---|---|---|
| Borrar un registro de Giselz | 1 fila | 0 filas |
| Editar un registro de Giselz | 1 fila | 0 filas |
| Pasarle un registro propio a Giselz | 1 fila | rechazado por RLS |
| Editar / borrar uno propio (deshacer) | 1 fila | 1 fila |
| Ver los registros de los dos | 2 | 2 |

Aplicada en producción y comprobado en vivo que registrar y "Deshacer"
siguen funcionando.

## Almacenamiento de avatares — ✅ ya aplicada

`20260923140000_avatar_storage.sql` (Fase 11) crea el bucket
`avatars` de Supabase Storage (público para lectura, solo fotos de
perfil, no datos sensibles) y las políticas RLS de `storage.objects`:
cada persona solo puede subir/reemplazar/borrar dentro de su propia
carpeta (`avatars/<su-uuid>/...`), nunca en la de su pareja. También
limita el tamaño (3 MB) y el tipo de archivo (solo imágenes) a nivel
de Supabase, no solo en el navegador.

`storage.objects` no la creamos nosotros (es infraestructura propia
de Supabase), así que para validarla se montó un *stub* local de esa
tabla + la función `storage.foldername()` que usa Supabase de verdad,
y se comprobó con datos reales: subir a tu propia carpeta funciona,
subir a la ajena falla, reemplazar tu propia foto funciona, borrar la
de tu pareja no afecta ninguna fila. El primer intento tenía un fallo
(faltaba la política de `SELECT`, y sin ella ni siquiera veías tu
propia foto) — se detectó y corrigió antes de dar la migración por
buena, no después.

## Dar de alta el Ratta Space (una sola vez) — ✅ ya hecho

`spaces` y `space_members` no tienen políticas de `INSERT` para la app:
la membresía se gestiona a mano, ya que solo existen dos personas y no
hay registro público. Tras crear las cuentas de Rocco y Giselz en
Supabase Auth (Fase 5), ejecuta en el SQL Editor (con sus UUID reales,
visibles en Authentication > Users):

```sql
insert into public.spaces (id, name, created_by)
values (gen_random_uuid(), 'Ratta Space', '<uuid de Rocco>')
returning id; -- guarda este id para el siguiente insert

insert into public.space_members (space_id, user_id, role) values
  ('<id del space anterior>', '<uuid de Rocco>', 'owner'),
  ('<id del space anterior>', '<uuid de Giselz>', 'member');
```

## `is_pinned` en `notes` — ✅ ya aplicada

`20260923120000_notes_pinning.sql` (Fase 10) añadió `is_pinned` a
`notes` para la función de fijar. Validada localmente antes de
aplicarla (migración + `UPDATE` respetando RLS), y confirmada
funcionando en producción.

## Cierre de seguridad en "Pregunta del día" — ✅ ya aplicada

`20260923130000_gate_question_answers_reveal.sql` (Fase 11, revisión
de seguridad). Hallazgo: el revelado de respuestas ("solo ves la de tu
pareja si ya has respondido tú") solo se aplicaba en
`QuestionOfTheDay.tsx`, no en la base de datos — la política
`question_answers_select_member` original solo comprobaba pertenencia
al espacio. Como la anon key es pública y cada usuario tiene su propio
token de sesión, cualquiera podía llamar a la API REST de Supabase
directamente y leer la respuesta ajena antes de responder, saltándose
la app por completo.

La migración añade una función `has_answered_round()` (`SECURITY
DEFINER`, mismo patrón que `is_space_member()`, necesaria para evitar
"infinite recursion detected in policy" al consultar `question_answers`
desde su propia política) y ajusta la política de `SELECT` para exigir
también que el usuario ya tenga su propia respuesta en esa ronda.

Validada localmente simulando el ataque exacto que encontró la
revisión: antes del fix, un usuario sin responder consultando
`question_answers` directamente veía la respuesta de su pareja (0
filas esperadas, filas reales encontradas); tras aplicar la migración,
la misma consulta devuelve 0 filas hasta que responde, y las 2
correctas después. No requiere ningún cambio en el código de la app.

## Cargar el banco de preguntas (una sola vez) — ✅ ya hecho

`questions` empieza vacía. Pega el contenido de `supabase/seed.sql`
(24 preguntas variadas) en el **SQL Editor**, una vez. Es contenido
compartido, no dato personal, pero se gestiona igual que el alta del
Ratta Space: a mano, nunca automáticamente desde la app. Puedes añadir
más preguntas después, en cualquier momento, con el mismo patrón
`insert into public.questions (text, category) values (...)`.

## Backups y restauración (Fase 15)

El **esquema** (tablas, RLS, funciones) ya está a salvo: vive en
`supabase/migrations/`, versionado en git. Si el proyecto de Supabase
desapareciera, se reconstruye entero aplicando esas migraciones en
orden a un proyecto nuevo.

Lo que **no** está respaldado en ningún sitio son los **datos**: las
notas, los registros de El Trono, las respuestas de Pregunta del día,
los mensajitos de cariño, las fotos de avatar. Eso solo existe dentro
de Supabase, y en el plan gratuito no hay copias automáticas — hay que
hacerlas a mano de vez en cuando.

### Opción A — con terminal (recomendada, lo respalda todo de una vez)

```bash
DATABASE_URL="postgresql://postgres:TU-PASSWORD@db.evmyyhjtycxdybdbmyjp.supabase.co:5432/postgres" \
  ./scripts/backup.sh
```

La cadena de conexión está en el panel de Supabase: **Project Settings
→ Database → Connection string → URI**. Usa la de "Direct connection"
o "Session pooler" (no la de "Transaction pooler", puerto 6543, que no
soporta `pg_dump`).

Esto genera un fichero `ratta-backup-AAAA-MM-DD_HHMM.sql` con todos los
datos (ya excluido de git en `.gitignore`, para no subir nunca datos
personales sin querer). Guárdalo en un sitio propio y privado — Google
Drive, iCloud, donde prefieras —, nunca en GitHub.

**Restaurar**: en un proyecto Supabase nuevo, aplicar las migraciones
(ver arriba) y luego cargar el volcado:

```bash
psql "$DATABASE_URL" -f ratta-backup-AAAA-MM-DD_HHMM.sql
```

### Opción B — sin terminal, desde el móvil o el navegador

Si no tienes un ordenador a mano con `pg_dump`/`psql` instalados,
Supabase permite exportar tabla por tabla desde el propio panel:
**Table Editor → (elige una tabla) → botón "Export data" → CSV**.

Tablas con datos personales que merece la pena exportar así de vez en
cuando: `notes`, `note_items`, `events`, `poop_entries`,
`question_rounds`, `question_answers`, `activity_log`, `profiles`.
(`spaces`, `space_members` y `questions` casi no cambian, y
`questions` además ya está en `supabase/seed.sql` — menos urgentes).

Para las fotos de perfil: **Storage → bucket `avatars`** → descargar
los archivos manualmente.

### Un aviso del plan gratuito

Los proyectos gratuitos de Supabase se **pausan solos tras ~1 semana
sin actividad**. Si algún día pasáis una temporada larga sin abrir la
app, entrad al panel de Supabase para reactivarlo antes de que os
extrañe que el login deje de funcionar — no es un fallo de la app, es
el proyecto dormido.

## Nota: StackBlitz no sirve para probar el login (usar Vercel)

El login (Fase 5) usa `middleware.ts`, que hace una llamada real a
`supabase.auth.getUser()` en cada petición. Probar esto en
**StackBlitz** (que simula Node.js dentro del navegador vía
WebContainers) produce un error interno de Next.js
(`Invariant: Expected workUnitAsyncStorage to have a store`) — un
fallo de compatibilidad conocido entre WebContainers y las APIs
internas de Next.js 15 relacionadas con `AsyncLocalStorage`, no un bug
en este código (verificado con un navegador real en un entorno de
desarrollo estándar: carga, hidratación, envío del formulario y manejo
de errores, todo correcto).

Por eso, para probar el login (y cualquier página protegida) en vivo,
se usa el despliegue de vista previa en **Vercel** en vez de
StackBlitz — adelantado desde la Fase 12 solo para poder probar esta
parte. Confirmado funcionando: login, Calendario y Notas, con las
cuentas reales de Rocco y Giselz.

**Importante sobre las URLs de Vercel**: cada despliegue individual
tiene una URL única que queda congelada para siempre en esa versión.
Para ver siempre la última versión de esta rama, usa la URL con
`-git-<rama>-` en el nombre (ej.
`ratta-app-git-claude-beautiful-mayer-5gaub5-<team>.vercel.app`), no
una URL de un despliegue concreto.

## Cómo se probaron estas migraciones

Antes de aplicarlas al proyecto real, se validaron contra un Postgres
16 local desechable (con un *stub* mínimo de `auth.users`/`auth.uid()`
imitando lo que Supabase provee de serie): las 3 migraciones aplican
sin errores, y una prueba de humo con tres usuarios en dos espacios
distintos confirmó el aislamiento por RLS (un usuario no ve ni puede
insertar datos en un espacio del que no es miembro).

Para la Fase 9 (Pregunta del día) se repitió el mismo método: se
aplicaron migraciones + `seed.sql` y se comprobó que las dos
restricciones clave de la lógica de "una ronda al día, una respuesta
por persona" funcionan de verdad a nivel de base de datos (no solo en
el código de la app): no se puede crear una segunda ronda el mismo día
para el mismo espacio, y no se puede responder dos veces a la misma
ronda.
