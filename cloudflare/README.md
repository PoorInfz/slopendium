# Publicar Slopendium en Cloudflare

| Pieza | Servicio |
| --- | --- |
| Web | Containers, con el `Dockerfile` de este repositorio |
| Entrada, HTTPS, dominio y caché | Un Worker (`src/index.ts`) |
| Imágenes | R2 |
| Base de datos | PostgreSQL de PlanetScale, creado y facturado desde Cloudflare |
| Mantener la web encendida y revisar repositorios | Cron Triggers |

Cloudflare no tiene PostgreSQL propio. PlanetScale es su socio para esto: lo creas desde su panel y llega en la misma factura.

## Antes de empezar

- Una cuenta con el **plan Workers Paid** (5 $ al mes): Containers no está en el gratuito.
- Un **dominio** dado de alta en esa cuenta.
- **Node.js 22** o posterior.
- **Docker** en marcha, solo si publicas desde tu ordenador. Con la publicación desde Git (paso 6) no hace falta.

Los precios cambian: compruébalos en [Containers](https://developers.cloudflare.com/containers/platform/pricing/), [R2](https://developers.cloudflare.com/r2/pricing/) y [PlanetScale](https://planetscale.com/pricing).

## 1. Base de datos

1. En el panel de Cloudflare entra en **Hyperdrive** y pulsa **Create PlanetScale**. Elige **Postgres** y la región más cercana a tu público. Para empezar basta un solo nodo.
2. En PlanetScale, abre la base, pulsa **Connect** y crea un rol que pueda crear tablas: la web aplica sola sus migraciones al arrancar.
3. Monta la dirección con esos datos, con el **puerto 5432** (el 6432 no sirve para las migraciones):

   ```text
   postgres://USUARIO:CLAVE@SERVIDOR:5432/postgres?sslmode=verify-full
   ```

La web se conecta directamente desde el contenedor. No necesitas crear una configuración de Hyperdrive.

## 2. Imágenes

1. Entra con la CLI y crea el bucket:

   ```sh
   cd cloudflare
   npm ci
   npx cf auth login
   npx cf r2 buckets create --name slopendium-images --location-hint weur
   ```

2. En el panel, en **R2**, crea un token de API con permiso de **lectura y escritura solo sobre ese bucket**. Guarda el *Access Key ID* y el *Secret Access Key*: no se vuelven a mostrar.

El bucket se queda privado: las imágenes las sirve la web.

## 3. Ajustes

Abre `cloudflare.config.ts` y cambia las primeras líneas: `DOMAIN`, `LOCATION` (cerca de la base de datos), `BUCKET` y `ACCOUNT_ID`, que aparece en la dirección del panel de Cloudflare.

## 4. Claves

```sh
cp secrets.example.json secrets.json
```

Rellena `secrets.json`. Git lo ignora: no lo subas a ningún sitio. Para usar el acceso con GitHub o GitLab, o sus tokens, añade también sus nombres a `OPTIONAL_SECRETS`.

La dirección de retorno de OAuth es `https://TU-DOMINIO/api/auth/github/callback`, o `gitlab` en lugar de `github`.

## 5. Publicar

```sh
npx cf deploy --dry-run                      # comprueba la configuración sin publicar
npx cf deploy --secrets-file secrets.json
```

La primera vez, el contenedor puede tardar varios minutos en estar disponible. Mientras tanto verás una página de espera («We'll be right back»).

Después, crea tu cuenta en la web y hazla administradora desde la carpeta principal:

```sh
cd ..
npm ci
DATABASE_URL="la misma dirección del paso 1" npm run make-admin -- tu_usuario
```

No ejecutes el seed en un sitio público: crea cuentas de ejemplo, una de ellas administradora.

## 6. Publicar solo con cada cambio (opcional)

En el panel, abre el Worker y conéctalo a tu repositorio de GitHub o GitLab en **Settings → Builds**:

- **Root directory:** `cloudflare`
- **Build command:** vacío
- **Deploy command:** `npx cf deploy`

Las claves del paso 4 se conservan entre publicaciones. En este caso la imagen se construye en Cloudflare y no necesitas Docker.

## Cómo funciona

- Todas las visitas van a **un único contenedor** de tipo `basic` (1/4 de vCPU y 1 GB). Si se queda corto, cambia `instance` en `src/index.ts`.
- Una versión nueva **sustituye a la anterior en la primera visita**. Hay unos segundos de espera mientras arranca.
- El Worker guarda en caché las imágenes y los archivos estáticos. Las páginas no, porque dependen de quién las mira.
- El Worker sustituye `X-Forwarded-For` por la IP real que da Cloudflare. Los límites de uso dependen de ella.

### Gastar menos

El cron de `cloudflare.config.ts` mantiene la web encendida. Si lo quitas, el contenedor se apaga tras 10 minutos sin visitas y solo pagas mientras funciona. A cambio, la siguiente visita espera a que arranque y los repositorios solo se revisan cuando hay alguien.

### Si algo falla

```sh
npx cf observability tail --worker slopendium
```

Si siempre ves la página de espera, casi seguro que es `DATABASE_URL`: revisa el puerto, la clave y que el rol pueda crear tablas. Para cambiar una clave:

```sh
npx cf workers secrets update DATABASE_URL --worker slopendium
```

Un contenedor en marcha conserva las claves con las que arrancó. Vuelve a publicar con algún cambio, o páralo desde el panel, para que use las nuevas.

### Copias de seguridad

Revisa la política de copias de tu plan de PlanetScale. R2 no hace copias por ti: si las imágenes te importan, sincroniza el bucket con otro sitio.
