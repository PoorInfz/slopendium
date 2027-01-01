# Slopendium for free on pages.dev, with your own server

The whole site at `https://slopendium.pages.dev`, with no domain, no open ports and no paid Cloudflare plan. You need an Ubuntu or Debian server that stays on, even if you already use it for something else.

```text
visit → slopendium.pages.dev (cloudflare/free/pages.ts) → slopendium-gate (cloudflare/free/gate.ts) → tunnel → 127.0.0.1:47317
```

## Install or update

With PostgreSQL already installed, on the server:

```sh
curl -fsSL https://github.com/PoorInfz/slopendium/raw/server/slopendium-server.tar.gz | tar xz
sudo bash slopendium-server/install.sh
```

The package is on the `server` branch, which only holds downloadable files.

Then create your account on the site and make it an administrator:

```sh
sudo bash slopendium-server/install.sh admin YOUR_USERNAME
```

Say who is responsible for the site and which address to write to, for the privacy and contact pages:

```sh
sudo bash slopendium-server/install.sh contact YOUR_EMAIL "YOUR NAME"
```

If the site has an X account, add it so it's shown at the top, in the footer and in contact. Without a name, it's removed:

```sh
sudo bash slopendium-server/install.sh x YOUR_ACCOUNT
```

If you forget your own password, `sudo bash slopendium-server/install.sh password YOUR_USERNAME` gives you a link to choose a new one. For everyone else, do it from the panel, under **Accounts**.

To update, repeat the first step. It backs up the database first and, if the new version doesn't start, goes back to the previous one. The other commands are listed at the top of `install.sh`.

The settings are in `/etc/slopendium/slopendium.env`; the images and 14 daily database backups, in `/var/lib/slopendium`. The backups don't include the images.

## Build the package

```sh
npm ci
bash server/package.sh
```

Building takes about 1500 MB of memory, which is why it's done on another computer. The package works on x64 and arm64.

## The Cloudflare side

1. **Tunnel:** Networking → Tunnels. One you already have on that server will do, without adding routes to it.
2. **VPC service:** HTTP type, with that tunnel, host `127.0.0.1` and port `47317`.
3. **`slopendium-gate` Worker:** `cloudflare/free/gate.ts`, with the service bound as `SERVER` and no `workers.dev` address.
4. **`slopendium` Pages project:** `cloudflare/free/pages.ts` as `_worker.js`, with the Worker bound as `GATE`.

To compile the two files:

```sh
npx esbuild cloudflare/free/pages.ts --bundle --format=esm --outfile=_worker.js
npx esbuild cloudflare/free/gate.ts --bundle --format=esm --outfile=gate.js
```

The free plan allows 100,000 requests a day **across all the projects in the account**, and each page uses several. If they run out, all of them stop responding until midnight (UTC). Workers VPC is in beta.

## Move to your own domain

Add the domain to the Pages project and run `sudo bash slopendium-server/install.sh address https://your-domain.com`.
