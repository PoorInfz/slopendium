# Publish Slopendium on Cloudflare

| Piece | Service |
| --- | --- |
| Site | Containers, with this repository's `Dockerfile` |
| Entry point, HTTPS, domain and cache | A Worker (`src/index.ts`) |
| Images | R2 |
| Database | PlanetScale PostgreSQL, created and billed from Cloudflare |
| Keeping the site on and checking repositories | Cron Triggers |

Cloudflare has no PostgreSQL of its own. PlanetScale is its partner for this: you create it from their dashboard and it comes on the same bill.

## Before you start

- An account with the **Workers Paid plan** ($5 a month): Containers isn't in the free one.
- A **domain** added to that account.
- **Node.js 22** or later.
- **Docker** running, only if you publish from your computer. Publishing from Git (step 6) doesn't need it.

Prices change: check them at [Containers](https://developers.cloudflare.com/containers/platform/pricing/), [R2](https://developers.cloudflare.com/r2/pricing/) and [PlanetScale](https://planetscale.com/pricing).

## 1. Database

1. In the Cloudflare dashboard, go to **Hyperdrive** and press **Create PlanetScale**. Choose **Postgres** and the region closest to your audience. A single node is enough to start.
2. In PlanetScale, open the database, press **Connect** and create a role that can create tables: the site applies its own migrations on start.
3. Build the address with those details, using **port 5432** (6432 doesn't work for migrations):

   ```text
   postgres://USER:PASSWORD@HOST:5432/postgres?sslmode=verify-full
   ```

The site connects directly from the container. You don't need to create a Hyperdrive configuration.

## 2. Images

1. Sign in with the CLI and create the bucket:

   ```sh
   cd cloudflare
   npm ci
   npx cf auth login
   npx cf r2 buckets create --name slopendium-images --location-hint weur
   ```

2. In the dashboard, under **R2**, create an API token with **read and write permission on that bucket only**. Keep the *Access Key ID* and the *Secret Access Key*: they aren't shown again.

The bucket stays private: the site serves the images.

## 3. Settings

Open `cloudflare.config.ts` and change the first lines: `DOMAIN`, `LOCATION` (near the database), `BUCKET` and `ACCOUNT_ID`, which appears in the address of the Cloudflare dashboard.

## 4. Secrets

```sh
cp secrets.example.json secrets.json
```

Fill in `secrets.json`. Git ignores it: don't upload it anywhere. To use sign-in with GitHub or GitLab, or their tokens, also add their names to `OPTIONAL_SECRETS`.

The OAuth callback address is `https://YOUR-DOMAIN/api/auth/github/callback`, or `gitlab` instead of `github`.

## 5. Publish

```sh
npx cf deploy --dry-run                      # checks the configuration without publishing
npx cf deploy --secrets-file secrets.json
```

The first time, the container can take several minutes to become available. Meanwhile you'll see a waiting page ("We'll be right back").

Then create your account on the site and make it an administrator from the main folder:

```sh
cd ..
npm ci
DATABASE_URL="the same address as in step 1" npm run make-admin -- your_username
```

Don't run the seed on a public site: it creates example accounts, one of them an administrator.

## 6. Publish automatically on every change (optional)

In the dashboard, open the Worker and connect it to your GitHub or GitLab repository in **Settings → Builds**:

- **Root directory:** `cloudflare`
- **Build command:** empty
- **Deploy command:** `npx cf deploy`

The secrets from step 4 are kept between deployments. In this case the image is built on Cloudflare and you don't need Docker.

## How it works

- Every visit goes to **a single container** of type `basic` (1/4 vCPU and 1 GB). If it falls short, change `instance` in `src/index.ts`.
- A new version **replaces the previous one on the first visit**. There's a wait of a few seconds while it starts.
- The Worker caches images and static files. Not pages, because they depend on who is looking.
- The Worker replaces `X-Forwarded-For` with the real IP given by Cloudflare. The usage limits depend on it.

### Spend less

The cron in `cloudflare.config.ts` keeps the site on. If you remove it, the container shuts down after 10 minutes without visits and you only pay while it runs. In exchange, the next visit waits for it to start, and repositories are only checked when someone is around.

### If something fails

```sh
npx cf observability tail --worker slopendium
```

If you always see the waiting page, it's almost certainly `DATABASE_URL`: check the port, the password and that the role can create tables. To change a secret:

```sh
npx cf workers secrets update DATABASE_URL --worker slopendium
```

A running container keeps the secrets it started with. Publish again with some change, or stop it from the dashboard, so it uses the new ones.

### Backups

Check the backup policy of your PlanetScale plan. R2 doesn't make backups for you: if the images matter to you, sync the bucket with another place.
