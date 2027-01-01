# Slopendium

[![They call it slop. We call it a collection.](docs/portada.jpg)](https://slopendium.com)

**The open-source catalogue of AI-made games.** Every game is a box you can open, with its instructions and the prompts behind it. Play them at **[slopendium.com](https://slopendium.com)**.

Made a game with AI? [Add it](https://slopendium.com/submit): it's free, and open and closed source are both welcome. Found a bug or have an idea? [Open an issue](https://github.com/PoorInfz/slopendium/issues) or say hi to [@slopendium](https://x.com/slopendium). The rest of this README is in Spanish.

---

**They call it slop. We call it a collection.** Catálogo comunitario de juegos hechos con IA, con sus instrucciones y los prompts con los que se hicieron, y laboratorio abierto para diseñar los siguientes.

El nombre une *slop* y *compendium*. Se ríe de la etiqueta, nunca de quien hace los juegos.

La plataforma es software libre con licencia MIT. Los juegos pueden ser de código abierto o cerrado: los abiertos enlazan su repositorio y su licencia; los cerrados llevan un sello propio y necesitan una demo, una descarga o una web.

## Qué incluye

- **Catálogo:** búsqueda, filtros que se comparten por enlace y rankings. Cada juego es una caja que se abre, con su cartucho y sus instrucciones.
- **Comunidad:** votos, guardados, valoraciones con desglose e hilos de feedback con estado.
- **The Lab:** ideas con minidiseño y seed prompts, equipo con roles y conversión en juego.
- **Perfiles:** los juegos, ideas y colaboraciones de cada persona, en una tarjeta de memoria.
- **Idiomas:** inglés por defecto, y español, portugués, francés y alemán desde el selector de la cabecera.
- **Moderación:** botón de reportar y panel para revisar, ocultar y destacar.

## Arrancar con Docker

```sh
cp .env.example .env
docker compose up --build -d
docker compose exec app ./docker-entrypoint.sh seed   # opcional: datos de ejemplo
```

Abre http://localhost:3000. Las migraciones se aplican solas al arrancar.

El seed muestra la contraseña de las cuentas de ejemplo (`admin`, `nora_vidal`…). En un sitio público no lo ejecutes: crea un usuario administrador.

## Arrancar en local

Necesitas Node.js 22 o posterior.

```sh
cp .env.example .env
docker compose up -d db    # o tu propio PostgreSQL 15+, ajustando DATABASE_URL
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

## Publicarlo en Cloudflare

La carpeta [`cloudflare`](cloudflare/README.md) tiene la configuración y una guía paso a paso: la web en Containers, las imágenes en R2 y la base de datos en PlanetScale desde el mismo panel.

Para tenerla gratis en `pages.dev` con un servidor tuyo detrás, sigue [`server`](server/README.md).

## Nombrar a un administrador

```sh
npm run make-admin -- nombre_de_usuario
docker compose exec app ./docker-entrypoint.sh make-admin nombre_de_usuario
```

## Subir un juego desde el servidor

Lo normal es subirlo desde la web. Si ya tienes la ficha preparada, `npm run import-game -- carpeta [usuario]` publica lo que haya en `carpeta/game.json`: los mismos campos que `gameSchema` (en `src/lib/validation/game.ts`), con los archivos de imagen en `thumbnail` y `gallery` en lugar de las direcciones. Sin usuario, sale a nombre de quien administra. Guarda las imágenes en `UPLOADS_DIR`, así que no sirve con S3.

## Privacidad, normas y contacto

Los textos están en `messages/legal`, uno por idioma. Describen lo que hace este código tal y como se instala con [`server`](server/README.md): si cambias qué datos se guardan, dónde o cuánto tiempo, cámbialos también. No son asesoramiento legal: que los revise alguien que sepa antes de fiarte de ellos.

`LEGAL_NAME` y `CONTACT_EMAIL` dicen quién responde de la web y a qué correo escribirle. `SITE_X` es la cuenta de X de la web: sale en la cabecera, el pie y contacto.

## Si alguien olvida su contraseña

La web no envía correos. En el panel, en **Cuentas**, el botón **Enlace de contraseña** crea uno que sirve una vez, durante 24 horas, y se lo mandas tú. Comprueba antes que lo pide la persona dueña de la cuenta: lo más seguro es enviarlo al correo con el que se registró.

En la página de entrada se dice que lo pidan por la página de contacto. Ahí salen `CONTACT_EMAIL`, `SITE_X` y las cuentas de X de quienes administran, si las tienen puestas en su perfil.

Las cuentas que administran no reciben enlaces desde el panel. Para ellas:

```sh
npm run reset-link -- nombre_de_usuario
docker compose exec app ./docker-entrypoint.sh reset-link nombre_de_usuario
```

## Juegos con crypto

Quien sube un juego dice si usa crypto y marca los hechos que se cumplen. El nivel de riesgo no lo elige: lo calcula `src/lib/crypto.ts` y sale en la caja, en el catálogo y encima del botón de jugar.

| Nivel | Cuándo |
| --- | --- |
| Alto | Hay que pagar para empezar, promete ganancias, tiene apuestas o guarda los fondos de la gente. También con tres motivos menores |
| Medio | Uno o dos motivos menores: pagar da ventaja, token o NFT con precio, el equipo controla el contrato, wallet obligatoria, sin contrato o sin auditoría enlazados |
| Menor | Ninguno de los anteriores, o solo red de pruebas |

Los logos de las redes son de [web3icons](https://github.com/0xa3k5/web3icons), con licencia MIT; cada uno es marca de su red.

Nadie verifica lo declarado, y la ficha lo avisa. Un administrador puede corregirlo editando el juego, y cualquiera puede reportarlo.

## Moderación

El panel está en `/admin` y solo existe para administradores.

- **Reportes:** agrupados por contenido, primero lo que más gente ha señalado.
- **En revisión:** con `MODERATION_MODE=manual`, los juegos nuevos esperan aquí. Con `auto` se publican al instante.
- **Juegos:** buscar, destacar en portada y ocultar.
- **Ocultos:** todo lo retirado, para poder devolverlo.

Ocultar no borra. Los juegos e ideas ocultos los sigue viendo su autor; una valoración oculta deja de contar para la nota.

## Imágenes

Con `STORAGE_DRIVER=local` se guardan en `UPLOADS_DIR` (en Docker, en el volumen `uploads`). Con `STORAGE_DRIVER=s3` van a cualquier bucket compatible; puede ser privado, porque la web las sirve desde `/uploads`. Haz copia de seguridad de ese almacén junto con la de la base de datos.

Se admiten PNG, JPEG y WebP de hasta 5 MB. El servidor comprueba el contenido real, las convierte a WebP y elimina sus metadatos.

## Partidas y datos de repositorios

- **Partidas:** se suma una al pulsar «Jugar ahora». La misma persona cuenta como mucho una cada 30 minutos por juego. Son partidas abiertas desde este sitio, no las que se juegan en otros.
- **Repositorios:** la pestaña Contribuir muestra estrellas, tareas abiertas y última actividad de GitHub, GitLab y Codeberg. Se guardan 20 minutos y, si el servicio falla, se enseña el último dato conocido.
- **Revisión automática:** el servidor mira cada 10 minutos qué repositorios han cambiado, 3 por tanda. Con `GITHUB_TOKEN` o `GITLAB_TOKEN` son 40; ponlo si tu catálogo pasa de unas decenas de juegos.

## Rankings

| Lista | Cómo se ordena |
| --- | --- |
| Trending | Votos, guardados, valoraciones, comentarios y partidas de los últimos 14 días. Lo de hace 3 días vale la mitad y lo del propio autor no cuenta. |
| Actualizados | Último cambio de la ficha o última actividad del repositorio, lo más reciente. Guardar la ficha sin cambios no cuenta. |
| Añadidos recientemente | Fecha de publicación. |
| Más votados | Total de votos. |
| Los que más retienen | Porcentaje de jugadores que vuelven otro día. Hacen falta 5 jugadores, y con pocos el puesto se calcula con prudencia. |

La retención solo cuenta a quien juega con la sesión iniciada: a las visitas anónimas no se les pone ninguna cookie de seguimiento.

## The Lab

Una idea se publica con su minidiseño y sus seed prompts, recibe votos y aportaciones, y reúne equipo. Cuando ya se puede jugar, «Convertir en juego» rellena la ficha del catálogo con lo escrito y enlaza las dos páginas. También se puede enlazar un juego ya subido, o deshacer el enlace.

## Compartir un juego

El botón «Compartir» de cada ficha da la caja como imagen de 1080 × 1350 y el badge, para una web o un README. La imagen está en `/api/games/mi-juego/box.png` y los enlaces a la ficha enseñan la misma caja.

```md
[![Mi juego en Slopendium](https://tu-sitio/api/games/mi-juego/badge.svg)](https://tu-sitio/games/mi-juego)
```

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` y `npm start` | Compila y arranca la versión de producción |
| `npm run format` | Da formato al código con Prettier |
| `npm run typecheck` y `npm run lint` | Comprueban tipos y estilo |
| `npm test` | Ejecuta los tests. Con `TEST_DATABASE_URL`, también los de base de datos |
| `npm run db:generate` | Crea una migración a partir de `src/db/schema.ts` |
| `npm run db:migrate` | Aplica las migraciones pendientes |
| `npm run db:seed` | Carga los datos de ejemplo; con `-- --reset` los vuelve a crear |

## Idiomas

El sitio sale en inglés hasta que alguien elige otro idioma en la cabecera. La elección se guarda en una cookie (`sl_lang`). Se traduce la interfaz; lo que escribe cada persona se queda en su idioma. Los badges, las imágenes para redes y lo que leen los buscadores salen siempre en inglés.

Para añadir un idioma:

1. Ponlo en `src/lib/locales.ts`.
2. Copia `messages/en.ts`, por ejemplo como `messages/it.ts`, y traduce los textos. TypeScript y `npm test` avisan si falta alguno.
3. Regístralo en `src/lib/i18n.ts` y en `cloudflare/src/unavailable.ts`.

Para cambiar el idioma por defecto, edita `DEFAULT_LOCALE` en `src/lib/locales.ts`.

## Límites de uso

Se guardan en PostgreSQL, así que sirven con varias instancias.

| Acción | Límite |
| --- | --- |
| Entrar | 8 intentos cada 15 minutos por IP y cuenta, y 50 por cuenta |
| Crear cuentas | 10 por hora e IP |
| Entrar con GitHub o GitLab | 30 cada 15 minutos por IP |
| Publicar juegos o ideas | 10 de cada por hora |
| Subir imágenes | 60 por hora |
| Escribir feedback o aportaciones | 30 por hora |
| Votar y guardar | 200 por hora |
| Reportar | 20 por hora |

## Publicarlo en un servidor propio

- Pon delante un proxy inverso con HTTPS que añada `X-Forwarded-For` y conserve `Host`. El límite de intentos usa esa IP.
- Define `APP_URL` con `https://` para que las cookies se marquen como `Secure`.
- Limita el tamaño de las peticiones a 6 MB en el proxy.
- Cambia `POSTGRES_PASSWORD` antes del primer arranque.

Todas las variables están explicadas en [`.env.example`](.env.example).

## Contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md). Licencia [MIT](LICENSE).
