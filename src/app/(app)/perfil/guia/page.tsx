import type { ComponentType, ReactNode } from "react";
import {
  Gift,
  CalendarDays,
  Crown,
  Camera,
  Gamepad2,
  Settings,
  Smile,
  Heart,
  HeartHandshake,
  MessageCircleHeart,
  Home,
  Images,
  Music,
  MessageCircleQuestion,
  NotebookPen,
  UserRound,
  Smartphone,
} from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { MarkGuideSeen } from "@/components/features/GuideWelcome";
import { StartNewsButton, StartTourButton } from "@/components/tour/StartTourButton";

function Section({
  icon: Icon,
  tint,
  title,
  children,
}: {
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  tint: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      className="mx-5 rounded-2xl border p-4"
      style={{
        background: `color-mix(in srgb, ${tint} 7%, var(--color-surface))`,
        borderColor: `color-mix(in srgb, ${tint} 20%, var(--color-line))`,
      }}
    >
      <h2 className="flex items-center gap-2 text-base" style={{ color: "var(--color-ink)" }}>
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
          style={{ background: `color-mix(in srgb, ${tint} 18%, var(--color-surface))`, color: tint }}
        >
          <Icon size={16} strokeWidth={2.3} />
        </span>
        {title}
      </h2>
      <div className="mt-2.5 space-y-2 text-sm leading-relaxed" style={{ color: "var(--color-muted)" }}>
        {children}
      </div>
    </section>
  );
}

function B({ children }: { children: ReactNode }) {
  return <b style={{ color: "var(--color-ink)" }}>{children}</b>;
}

const BADGES: [string, string][] = [
  ["🎉 Primera vez", "tu primer registro"],
  ["💩 Debutante", "10 registros"],
  ["🚽 Asiduo/a", "50 registros"],
  ["👑 Realeza del Trono", "100 registros"],
  ["🔥 En racha", "3 días seguidos"],
  ["🔥🔥 Una semana entera", "7 días seguidos"],
  ["🏅 Un mes sin fallar", "30 días seguidos"],
  ["✌️ Doblete / ⚡ Triplete", "2 o 3 en un mismo día"],
  ["🌅 Madrugador/a", "uno entre las 5 y las 7 de la mañana"],
  ["🦉 Noctámbulo/a", "uno entre las 12 y las 5 de la madrugada"],
];

export default function GuiaPage() {
  return (
    <>
      <MarkGuideSeen />
      <PageHeader title="Cómo funciona Ratta" subtitle="Una vuelta rápida por todo" backHref="/perfil" />

      <div className="mt-5 flex flex-col gap-4 pb-4">
        <StartTourButton />
        <StartNewsButton />

        <p className="mx-5 text-sm leading-relaxed" style={{ color: "var(--color-muted)" }}>
          Ratta es vuestro rincón privado: solo existen dos cuentas, la tuya y la de tu pareja, y nadie
          más puede ver nada de lo que hay dentro. 💞
        </p>

        <Section icon={Smartphone} tint="var(--color-accent-2)" title="Tenla como una app">
          <p>
            En Safari, toca <B>Compartir</B> (el cuadrado con la flecha hacia arriba) y luego{" "}
            <B>Añadir a pantalla de inicio</B>. Te aparece el icono de Ratta y se abre a pantalla completa,
            como cualquier otra app.
          </p>
        </Section>

        <Section icon={Home} tint="var(--color-accent)" title="Inicio">
          <p>Tu resumen de un vistazo, en cuanto abres la app:</p>
          <p>
            • <B>Días juntos</B> desde el 6 de marzo de 2026. Cada mes, cada año y cada 100 días hay
            celebración. 🎉
          </p>
          <p>
            • <B>Próximo plan</B> del calendario, con cuántos días faltan.
          </p>
          <p>
            • <B>Recuerdo del día</B>: cada día, una de vuestras fotos.
          </p>
          <p>
            • <B>Pregunta del día</B>, <B>Cariño</B>, vuestra <B>música</B>, <B>El Trono</B> y tu{" "}
            <B>nota fijada</B>, para usarlos sin cambiar de pestaña.
          </p>
        </Section>

        <Section icon={MessageCircleHeart} tint="var(--color-accent)" title="Chat">
          <p>
            Vuestro chat privado, en la pestaña <B>Chat</B>. Los mensajes llegan al instante, y si tenéis las
            notificaciones activadas, os avisa aunque la app esté cerrada.
          </p>
          <p>
            Con el botón 📷 puedes mandar <B>fotos</B> (con un texto si quieres). Toca una foto para verla en grande.
            Son privadas: solo las veis vosotros dos.
          </p>
          <p>
            Toca la <B>cara o el nombre</B> de tu pareja, arriba, y se abre su <B>carnet de Ratta</B> 🪪 holográfico:
            arrástralo para girarlo y tócalo para darle la vuelta. Debajo de su nombre ves su <B>estado</B> de ánimo.
          </p>
          <p>
            Si tu pareja te ha escrito y aún no lo has visto, el icono del Chat de la barra de abajo lleva un{" "}
            <B>globo rojo</B> con cuántos mensajes tienes pendientes. Se quita al entrar al chat.
          </p>
        </Section>

        <Section icon={MessageCircleQuestion} tint="var(--color-accent)" title="Pregunta del día">
          <p>
            Cada día sale una pregunta nueva para los dos. Tú respondes la tuya, y la respuesta de tu pareja{" "}
            <B>solo se desbloquea cuando los dos hayáis contestado</B>. Así nadie se copia. 😉
          </p>
        </Section>

        <Section icon={Heart} tint="var(--color-accent)" title="Cariño">
          <p>
            Toca <B>Mandar un mensajito</B> y elige uno de sus tres grupos: <B>Cariño</B> (🥰 Te quiero, 🥺 Te
            echo de menos…), <B>Planes</B> (🛌 ¿Pijamada?, 🍕 Tengo hambre, 🚬 ¿Fumamos?…) y <B>Tonterías</B> (💩
            Tengo caca, 💨 el pedo que flipas…). Se envía al momento y a tu pareja le aparece en Inicio (y le llega
            como notificación).
          </p>
        </Section>

        <Section icon={CalendarDays} tint="var(--color-accent-2)" title="Calendario">
          <p>
            Vuestros planes en tres vistas: <B>Lista</B> (lo próximo), <B>Mes</B> (con un puntito en los días
            con algo; toca un día para verlo) y <B>Semana</B>.
          </p>
          <p>
            Para añadir un plan: título, fecha y hora (o <B>Todo el día</B>), y si quieres, ubicación y notas.
            La papelera 🗑️ lo borra.
          </p>
          <p>
            Toca un plan para abrirlo. Desde el día del plan podéis <B>añadirle fotos</B> 📸 (varias a la vez, de la
            cámara o la galería) y quedan guardadas en él. Los planes con fotos lo indican en el calendario.
          </p>
        </Section>

        <Section icon={NotebookPen} tint="var(--color-accent-2)" title="Notas">
          <p>
            Dos tipos: <B>Texto</B> para escribir lo que sea, y <B>Lista</B> con casillas para ir marcando
            (la compra, planes, pelis pendientes…).
          </p>
          <p>
            Toca una nota para abrirla entera y editarla. La chincheta 📌 la fija arriba y en Inicio, y el
            buscador encuentra cualquier nota por su texto.
          </p>
        </Section>

        <Section icon={Crown} tint="var(--color-gold)" title="El Trono">
          <p>
            El juego más serio de la app. 👑 Cada vez que vayas al baño, toca el botón <B>+</B> (en{" "}
            <B>Juegos → El Trono</B> o en Inicio). Si le das sin querer, tienes unos segundos para darle a <B>Deshacer</B>.
          </p>
          <p>
            Compara con tu pareja cuántas llevas hoy, esta semana, el mes y el año, vuestras rachas, el récord
            en un día y la gráfica de la última semana.
          </p>
          <p>Y hay logros por desbloquear:</p>
          <ul className="space-y-1">
            {BADGES.map(([badge, how]) => (
              <li key={badge} className="flex items-baseline justify-between gap-3">
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-xs"
                  style={{
                    background: "color-mix(in srgb, var(--color-accent) 12%, var(--color-surface))",
                    color: "var(--color-accent)",
                  }}
                >
                  {badge}
                </span>
                <span className="text-right text-xs">{how}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section icon={Gamepad2} tint="var(--color-accent-2)" title="Flappy Rata">
          <p>
            El tercer juego de <B>Juegos</B> 🐀 Toca la pantalla para que la rata vuele y esquiva las tuberías: cada
            una que pasas es un punto, y cada vez va más rápido.
          </p>
          <p>
            Abajo tenéis los <B>récords</B> de los dos (con el mejor de hoy y cuántas partidas lleváis). Si le quitas
            el récord a tu pareja, le llega un aviso para picarla. 😈
          </p>
        </Section>

        <Section icon={Camera} tint="var(--color-accent)" title="Momento Ratta">
          <p>
            Vuestro BeReal 📸 Una vez al día, a una hora al azar entre las 10:00 y las 22:00, os llega un aviso a los
            dos a la vez. Tenéis <B>10 minutos</B> para hacer una foto con la cámara de lo que estéis haciendo en
            ese momento (se puede subir más tarde, pero queda marcada como tarde).
          </p>
          <p>
            No verás la foto de tu pareja hasta que subas la tuya. Mientras no la hayas subido, te lo recuerda un
            aviso arriba del todo en Inicio. Los Momentos quedan guardados en el <B>Calendario</B>: los días con 📸
            los tienen; toca el día para verlos.
          </p>
        </Section>

        <Section icon={HeartHandshake} tint="var(--color-accent)" title="Corazones">
          <p>
            El otro juego de la pestaña <B>Juegos</B>: un corazón gigante que puedes pulsar todo lo rápido que
            quieras. Cada toque es un corazón para tu pareja 💘
          </p>
          <p>
            Abajo tenéis el <B>ranking</B> de hoy, la semana, el mes y el total, con corona para quien va ganando y
            el récord en un día. A tu pareja le llega un aviso cuando empiezas a mandarle corazones (no uno por
            toque, tranquilidad).
          </p>
        </Section>

        <Section icon={Images} tint="var(--color-gold)" title="Recuerdos">
          <p>
            Vuestra galería de fotos juntos. Entra desde Inicio o desde tu Perfil, toca <B>Añadir un recuerdo</B>,
            elige la foto y, si quieres, ponle un pie y la fecha.
          </p>
          <p>
            Las fotos son <B>privadas</B>: solo las veis vosotros dos. Cada uno puede borrar las que ha subido él/ella.
          </p>
        </Section>

        <Section icon={Gift} tint="var(--color-accent)" title="Ratta Wrapped">
          <p>
            Vuestro año juntos, como el Wrapped de Spotify: sale cada <B>diciembre</B> (os llega un aviso a los dos) y
            la semana de cada aniversario. Entra desde Inicio o desde tu Perfil y dale a <B>Empezar</B> (lleva música:
            el altavoz de arriba la quita).
          </p>
          <p>
            Las pantallas pasan solas. <B>Desliza</B> o toca a la derecha para seguir y a la izquierda para volver;
            mantén pulsado para pararlo. Al final podéis <B>compartir</B> el resumen como imagen.
          </p>
        </Section>

        <Section icon={Music} tint="var(--color-accent-2)" title="Nuestra música">
          <p>
            Vuestra playlist de Spotify, en Inicio. Dale al play para escucharla ahí mismo, o a{" "}
            <B>Abrir en Spotify</B> para ir a la app.
          </p>
        </Section>

        <Section icon={Smile} tint="var(--color-accent)" title="Tu estado y tu carnet">
          <p>
            En <B>Perfil → Tu estado</B> dices cómo estás: 😍 enamorado/a, 🥺 desatendido/a, 😠 enfadado/a, 💩
            cagón/a… con una nota si quieres. A tu pareja le llega un aviso y lo ve en el chat y en tu carnet.
          </p>
          <p>
            Y con <B>Ver mi carnet de Ratta</B> ves el tuyo: tu foto, tu portada por detrás, tu nº de socia/o y los
            días que lleváis juntos.
          </p>
        </Section>

        <Section icon={Settings} tint="var(--color-accent)" title="Ajustes">
          <p>
            En <B>Perfil → Ajustes</B> eliges el <B>tema</B> (claro, oscuro o automático, según tu móvil), la{" "}
            <B>letra grande</B>, si quieres menos <B>animaciones</B> o la pantalla de carga, y qué{" "}
            <B>tarjetas</B> ver en Inicio. Se guardan en cada móvil. Desde ahí también puedes repetir el tutorial.
          </p>
        </Section>

        <Section icon={UserRound} tint="var(--color-accent-2)" title="Perfil">
          <p>
            Tu <B>foto de perfil</B> y tu <B>foto de portada</B> (toca cualquiera de las dos para cambiarla: antes de
            subirla puedes <B>moverla y ampliarla</B> con los dedos para encuadrarla a tu gusto), tu{" "}
            <B>nombre</B> (el que ve tu pareja), <B>cambiar la contraseña</B>, <B>cerrar sesión</B> y esta guía.
          </p>
          <p>
            Y las <B>notificaciones</B>: actívalas una vez en cada móvil y te avisará cuando tu pareja te escriba, te
            mande cariño, añada un plan, fotos a un plan, una nota o un recuerdo, responda la pregunta del día, visite El Trono, te mande corazones o te quite el récord de Flappy Rata, y cuando suene el Momento Ratta. En el
            iPhone solo funcionan con la app instalada en la pantalla de inicio.
          </p>
        </Section>

        <p className="mx-5 mt-2 text-center text-sm" style={{ color: "var(--color-muted)" }}>
          Hecha con mucho cariño, para Rokito y Giselz. 💞
        </p>
      </div>
    </>
  );
}
