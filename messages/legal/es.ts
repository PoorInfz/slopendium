import type { LegalTexts } from "./en";

export const es: LegalTexts = {
  updated: "Última actualización: {date}",
  owner: {
    named: "**{name}** lleva {app} y es responsable de tus datos. Puedes escribirle desde la [página de contacto](/contact).",
    unnamed: "Quienes llevan {app} son responsables de tus datos. Puedes escribirles desde la [página de contacto](/contact).",
  },
  privacy: {
    title: "Privacidad",
    intro: "Qué sabe {app} de ti, para qué lo usa y cómo borrarlo.",
    sections: [
      { title: "Quién es responsable", body: "{owner}" },
      {
        title: "Qué guardamos",
        body: `- **Tu cuenta:** nombre de usuario, correo, fecha de alta y tu contraseña cifrada. Nadie puede leerla, tampoco nosotros. Si entras con GitHub o GitLab, también tu identificador allí y la dirección de tu foto de perfil.
- **Lo que decides compartir:** tu perfil, tu cuenta de X, tus enlaces, juegos, imágenes, ideas, votos, valoraciones y mensajes.
- **Lo que juegas con la sesión iniciada:** qué juegos has abierto, el primer y el último día, y cuántos días distintos. Sirve para el ranking «Los que más retienen», que solo muestra totales.
- **Tu dirección IP:** durante un día, más o menos, para frenar a quien prueba contraseñas, hace spam o infla las partidas.

Puedes mirar la web sin cuenta. En ese caso contamos la partida, pero no quién eres.`,
      },
      {
        title: "Qué ve todo el mundo",
        body: "Tu nombre de usuario, tu perfil y todo lo que publicas. Tu correo solo lo veis tú y quienes administran la web. Tus votos solo aparecen sumados.",
      },
      {
        title: "Qué no hacemos",
        body: "No vendemos tus datos, no ponemos anuncios, no usamos servicios de analítica y no tomamos decisiones automáticas sobre ti.",
      },
      {
        title: "Por qué podemos usarlos",
        body: `- **Para darte el servicio que has pedido:** tu cuenta y lo que publicas.
- **Por nuestro interés legítimo en que la web sea segura y útil:** las direcciones IP, los reportes y el recuento de partidas. Puedes oponerte escribiéndonos.`,
      },
      {
        title: "Quién más interviene",
        body: `- **Cloudflare** entrega la web y la protege, así que todo el tráfico pasa por ella, incluida tu dirección IP. Es una empresa de Estados Unidos y puede tratar datos fuera del Espacio Económico Europeo según su acuerdo de tratamiento de datos.
- **La empresa que aloja el servidor**, donde están la base de datos y las imágenes.
- **GitHub y GitLab**, solo si entras con ellos. También les pedimos datos públicos de los repositorios enlazados aquí, sin enviarles nada sobre ti.
- **Roblox y Steam**, en los juegos de aquí que también están allí. Nuestro servidor les pide sus cifras públicas, sin enviarles nada sobre ti.
- **Otras webs:** algunas descripciones y fotos de perfil cargan imágenes de otros servidores, que verán tu dirección IP. Los juegos se abren en las webs de sus creadores, con sus propias normas.

También entregaremos datos si la ley nos obliga.`,
      },
      {
        title: "Cookies",
        body: `Solo las que la web necesita para funcionar. Por eso no hay aviso:

- \`sl_session\`: mantiene tu sesión abierta, 30 días.
- \`sl_lang\` y \`sl_theme\`: recuerdan tu idioma y el modo claro u oscuro, un año.
- Al entrar con GitHub o GitLab, una temporal que dura 10 minutos.

Cloudflare puede añadir sus propias cookies de seguridad.`,
      },
      {
        title: "Cuánto tiempo lo guardamos",
        body: `Hasta que lo borres. En [los ajustes de tu cuenta](/settings) puedes borrarla entera, con tu perfil, juegos, imágenes, ideas, votos, valoraciones y mensajes. Los mensajes que tengan respuestas se quedan en su sitio, pero vacíos y sin firma.

Lo borrado puede seguir en nuestras copias de seguridad unas dos semanas.`,
      },
      {
        title: "Tus derechos",
        body: `Puedes pedir una copia de tus datos, corregirlos, borrarlos, llevártelos a otro sitio, o limitar su uso u oponerte a él. Muchas de estas cosas las haces desde tu cuenta. Para el resto, usa la [página de contacto](/contact). Te responderemos en un mes como máximo.

Si crees que hemos tratado mal tus datos, puedes reclamar ante la autoridad de protección de datos de tu país. En España es la [AEPD](https://www.aepd.es).`,
      },
      { title: "Edad mínima", body: "Para crear una cuenta hay que tener al menos 16 años." },
      { title: "Cambios", body: "Si cambiamos algo importante, lo avisaremos en la web antes de que se aplique." },
    ],
  },
  rules: {
    title: "Normas",
    intro: "En resumen: sube lo que sea tuyo, cuenta la verdad sobre ello y trata bien a la gente.",
    sections: [
      {
        title: "Qué puedes subir",
        body: `Juegos hechos con ayuda de IA, terminados o no, e ideas para hacerlos. No hace falta que sean de código abierto.

Tienen que ser tuyos o contar con el permiso de quien los hizo. Eso incluye el código, el arte, la música y las marcas que uses.`,
      },
      {
        title: "Qué no se permite",
        body: `- Contenido ilegal y cualquier contenido sexual con menores.
- Contenido sexual explícito.
- Odio, amenazas, acoso o datos privados de otras personas.
- Programas maliciosos, estafas o enlaces que llevan a un sitio distinto del que dicen.
- Hacerse pasar por otra persona o presentar como propio el trabajo de otra.
- Spam, o usar varias cuentas para inflar votos o partidas.`,
      },
      {
        title: "Juegos con crypto",
        body: `Si tu juego usa tokens, NFT o una wallet, dilo al subirlo y responde la verdad a las preguntas. Ocultarlo es motivo para retirarlo.

El nivel de riesgo se calcula con lo que declara quien lo sube. {app} no lo comprueba y no es un consejo financiero. No metas dinero que no puedas permitirte perder.`,
      },
      {
        title: "Tu trabajo sigue siendo tuyo",
        body: "Publicar aquí no nos da tu juego. Solo nos permites mostrar en {app} lo que subes, como los textos y las imágenes, mientras esté publicado. La licencia que elijas decide qué pueden hacer los demás con él.",
      },
      {
        title: "Los juegos de otras personas",
        body: "Son de quienes los crearon y se abren en sus propias webs. No revisamos su código ni respondemos de lo que pase allí. Ten el mismo cuidado que con cualquier otro enlace.",
      },
      {
        title: "Reportes y retiradas",
        body: `Si ves algo que incumple estas normas, usa el botón **Reportar** que tiene al lado. Si alguien ha subido tu trabajo sin permiso, escríbenos desde la [página de contacto](/contact) con un enlace a eso y otro a tu original.

Los reportes los mira una persona. Podemos ocultar o retirar contenido y cerrar cuentas que incumplan las normas. Si te pasa y no estás de acuerdo, escríbenos: te diremos el motivo y lo revisaremos otra vez.`,
      },
      {
        title: "Tu cuenta",
        body: "Hay que tener al menos 16 años. Cuida tu contraseña y no la compartas. Puedes borrar tu cuenta cuando quieras desde [los ajustes](/settings).",
      },
      {
        title: "El servicio",
        body: `{app} es gratis. Hacemos lo que podemos, pero no podemos prometer que funcione siempre ni que nunca se pierda nada, así que guarda tu propia copia de lo que subas. Nada de esto te quita los derechos que te da la ley.

Si cambiamos estas normas en algo importante, lo avisaremos en la web antes de que se apliquen.`,
      },
    ],
  },
  contact: {
    title: "Contacto",
    intro: "Para preguntas sobre la web, sobre tus datos o sobre algo que no debería estar aquí.",
    email: "Correo",
    x: "En X",
    none: "Quienes administran la web aún no han puesto cómo contactar.",
    reportTitle: "Para avisar de un juego o un mensaje",
    report: "Lo más rápido es el botón Reportar que tiene al lado.",
    passwordTitle: "Si has olvidado tu contraseña",
    password: "Dinos tu nombre de usuario. Enviaremos un enlace para elegir otra al correo con el que te registraste.",
  },
};
