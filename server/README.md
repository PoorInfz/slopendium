# Slopendium gratis en pages.dev, con tu propio servidor

La web completa en `https://slopendium.pages.dev`, sin dominio, sin abrir puertos y sin el plan de pago de Cloudflare. Hace falta un servidor Ubuntu o Debian encendido, aunque ya lo uses para otra cosa.

```text
visita → slopendium.pages.dev (cloudflare/free/pages.ts) → slopendium-gate (cloudflare/free/gate.ts) → túnel → 127.0.0.1:47317
```

## Instalar o actualizar

Con PostgreSQL ya instalado, en el servidor:

```sh
curl -fsSL https://github.com/PoorInfz/slopendium/raw/server/slopendium-server.tar.gz | tar xz
sudo bash slopendium-server/instala.sh
```

El paquete está en la rama `server`, que solo contiene ese archivo.

Después crea tu cuenta en la web y hazla administradora:

```sh
sudo bash slopendium-server/instala.sh admin TU_USUARIO
```

Di quién responde de la web y a qué correo escribirle, para las páginas de privacidad y contacto:

```sh
sudo bash slopendium-server/instala.sh contacto TU_CORREO "TU NOMBRE"
```

Si la web tiene cuenta de X, ponla para que salga arriba, en el pie y en contacto. Sin nombre, la quita:

```sh
sudo bash slopendium-server/instala.sh x TU_CUENTA
```

Si olvidas tu propia contraseña, `sudo bash slopendium-server/instala.sh clave TU_USUARIO` te da un enlace para elegir otra. A los demás se lo das desde el panel, en **Cuentas**.

Para actualizar se repite lo mismo. Antes guarda una copia de la base de datos y, si lo nuevo no arranca, vuelve a lo anterior. Las demás órdenes están al principio de `instala.sh`.

Los ajustes están en `/etc/slopendium/slopendium.env`; las imágenes y 14 copias diarias de la base de datos, en `/var/lib/slopendium`. Las copias no incluyen las imágenes.

## Preparar el paquete

```sh
npm ci
bash server/empaqueta.sh
```

Compilar pide unos 1500 MB de memoria, por eso se hace en otro ordenador. El paquete vale para x64 y arm64.

## La parte de Cloudflare

1. **Túnel:** Networking → Tunnels. Vale uno que ya tengas en ese servidor, sin añadirle rutas.
2. **Servicio VPC:** tipo HTTP, con ese túnel, host `127.0.0.1` y puerto `47317`.
3. **Worker `slopendium-gate`:** `cloudflare/free/gate.ts`, con el servicio enlazado como `SERVER` y sin dirección `workers.dev`.
4. **Proyecto de Pages `slopendium`:** `cloudflare/free/pages.ts` como `_worker.js`, con el Worker enlazado como `GATE`.

Para compilar los dos archivos:

```sh
npx esbuild cloudflare/free/pages.ts --bundle --format=esm --outfile=_worker.js
npx esbuild cloudflare/free/gate.ts --bundle --format=esm --outfile=gate.js
```

El plan gratuito admite 100.000 peticiones al día **entre todos los proyectos de la cuenta**, y cada página gasta varias. Si se agotan, dejan de responder todos hasta medianoche (UTC). Workers VPC está en beta.

## Cambiar a un dominio propio

Añade el dominio al proyecto de Pages y ejecuta `sudo bash slopendium-server/instala.sh direccion https://tu-dominio.com`.
