# Slopendium

[![They call it slop. We call it a collection.](docs/cover.jpg)](https://slopendium.com)

**The open-source catalogue of AI-made games.** Every game is a box you can open, with its instructions and the prompts behind it. Play them at **[slopendium.com](https://slopendium.com)**.

Made a game with AI? [Add it](https://slopendium.com/submit): it's free, and open and closed source are both welcome. Found a bug or have an idea? [Open an issue](https://github.com/PoorInfz/slopendium/issues) or say hi to [@slopendium](https://x.com/slopendium).

The name joins *slop* and *compendium*. It laughs at the label, never at the people who make the games.

The platform is free software under the MIT license. Games can be open or closed source: open ones link their repository and license; closed ones carry their own seal and need a demo, a download or a website.

## What's inside

- **Catalogue:** search, filters you can share as a link, and rankings. Each game is a box that opens, with its cartridge and instructions.
- **Community:** votes, saved games, ratings with a breakdown, and feedback threads with a status.
- **The Lab:** ideas with a mini design document and seed prompts, a team with roles, and a way to turn them into a game.
- **Profiles:** each person's games, ideas and contributions, on a memory card.
- **Languages:** English by default, plus Spanish, Portuguese, French and German from the picker in the header.
- **Moderation:** a report button and a panel to review, hide and feature.

## Start with Docker

```sh
cp .env.example .env
docker compose up --build -d
docker compose exec app ./docker-entrypoint.sh seed   # optional: example data
```

Open http://localhost:3000. Migrations are applied automatically on start.

The seed prints the password of the example accounts (`admin`, `nora_vidal`…). Don't run it on a public site: create an administrator instead.

## Start locally

You need Node.js 22 or later.

```sh
cp .env.example .env
docker compose up -d db    # or your own PostgreSQL 15+, adjusting DATABASE_URL
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

## Publish it on Cloudflare

The [`cloudflare`](cloudflare/README.md) folder has the configuration and a step-by-step guide: the site on Containers, the images on R2 and the database on PlanetScale, all from the same dashboard.

To have it for free on `pages.dev` with a server of your own behind it, follow [`server`](server/README.md).

## Make someone an administrator

```sh
npm run make-admin -- username
docker compose exec app ./docker-entrypoint.sh make-admin username
```

## Add a game from the server

Games are normally added from the site. If you already have everything prepared, `npm run import-game -- folder [username]` publishes what's in `folder/game.json`: the same fields as `gameSchema` (in `src/lib/validation/game.ts`), with image files in `thumbnail` and `gallery` instead of addresses. Without a username, it goes under the administrator's name. It saves the images in `UPLOADS_DIR`, so it doesn't work with S3.

## Privacy, rules and contact

The texts are in `messages/legal`, one per language. They describe what this code does as installed with [`server`](server/README.md): if you change what data is stored, where or for how long, change them too. They aren't legal advice: have someone qualified review them before you rely on them.

`LEGAL_NAME` and `CONTACT_EMAIL` say who is responsible for the site and which address to write to. `SITE_X` is the site's X account: it's shown in the header, the footer and contact.

## If someone forgets their password

The site doesn't send email. In the panel, under **Accounts**, the **Password link** button creates a link that works once, for 24 hours, and you send it yourself. First check that it's the owner of the account who is asking: the safest option is to send it to the email address they signed up with.

The sign-in page tells people to ask for it through the contact page. That page shows `CONTACT_EMAIL`, `SITE_X` and the administrators' X accounts, if they've added them to their profile.

Administrator accounts can't get links from the panel. For those:

```sh
npm run reset-link -- username
docker compose exec app ./docker-entrypoint.sh reset-link username
```

## Games with crypto

Whoever uploads a game says whether it uses crypto and ticks the facts that apply. They don't choose the risk level: `src/lib/crypto.ts` calculates it, and it's shown on the box, in the catalogue and above the play button.

| Level | When |
| --- | --- |
| High | You have to pay to start, it promises earnings, it has gambling, or it holds people's funds. Also with three minor reasons |
| Medium | One or two minor reasons: paying gives an advantage, a token or NFTs with a price, the team controls the contract, a wallet is required, no contract or audit linked |
| Lower | None of the above, or only a test network |

The network logos come from [web3icons](https://github.com/0xa3k5/web3icons), under the MIT license; each one is a trademark of its network.

Nobody verifies what's declared, and the game's page says so. An administrator can correct it by editing the game, and anyone can report it.

## Moderation

The panel is at `/admin` and only exists for administrators.

- **Reports:** grouped by content, with what most people have flagged first.
- **In review:** with `MODERATION_MODE=manual`, new games wait here. With `auto` they're published instantly.
- **Games:** search, feature on the home page and hide.
- **Hidden:** everything that was taken down, so it can be put back.

Hiding doesn't delete. Authors can still see their hidden games and ideas; a hidden rating stops counting towards the score.

## Images

With `STORAGE_DRIVER=local` they're saved in `UPLOADS_DIR` (with Docker, in the `uploads` volume). With `STORAGE_DRIVER=s3` they go to any compatible bucket; it can be private, because the site serves them from `/uploads`. Back up that storage along with the database.

PNG, JPEG and WebP files up to 5 MB are accepted. The server checks their real content, converts them to WebP and removes their metadata.

## Plays, repository, Roblox and Steam data

- **Plays:** one is added when "Play now" is pressed. The same person counts at most once every 30 minutes per game. These are plays opened from this site, not the ones played elsewhere.
- **Repositories:** the Contribute tab shows stars, open issues and latest activity from GitHub, GitLab and Codeberg. They're kept for 20 minutes and, if the service fails, the last known data is shown.
- **Roblox:** games made with Roblox Studio link to their Roblox page, and theirs here shows who's playing, visits, likes and latest update. It comes from Roblox's public API, without a key, and is kept for 20 minutes too. Roblox games are checked for updates about once an hour.
- **Steam:** any game can link to its Steam page, whatever engine it's made with. Its page here then shows who's playing, reviews, the latest news and, before release, the date. It comes from Steam's public API, without a key, with the same timings as Roblox. Having that link also puts the game under "Steam" in the platform filter.
- **Automatic checks:** every 10 minutes the server looks at which repositories have changed, 3 per batch. With `GITHUB_TOKEN` or `GITLAB_TOKEN` it's 40; set one if your catalogue grows past a few dozen games.

## Rankings

| List | How it's sorted |
| --- | --- |
| Trending | Votes, saves, ratings, comments and plays from the last 14 days. What happened 3 days ago is worth half, and what the author does doesn't count. |
| Recently updated | Latest change to the page, latest repository activity, latest Roblox update or latest news on Steam, whichever is newest. Saving the page without changes doesn't count. |
| Recently added | Publication date. |
| Most voted | Total votes. |
| Most returned to | Percentage of players who come back another day. It takes 5 players, and with few of them the position is calculated cautiously. |

Retention only counts people who play while signed in: anonymous visitors get no tracking cookie.

## The Lab

An idea is published with its mini design document and seed prompts, gets votes and contributions, and gathers a team. Once it can be played, "Turn it into a game" fills in the catalogue page with what was already written and links the two. You can also link a game that's already uploaded, or undo the link.

## Share a game

The "Share" button on each game gives you its box as a 1080 × 1350 image and a badge, for a website or a README. The image is at `/api/games/my-game/box.png`, and links to the game show the same box.

```md
[![My game on Slopendium](https://your-site/api/games/my-game/badge.svg)](https://your-site/games/my-game)
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` and `npm start` | Build and start the production version |
| `npm run format` | Formats the code with Prettier |
| `npm run typecheck` and `npm run lint` | Check types and style |
| `npm test` | Runs the tests. With `TEST_DATABASE_URL`, the database ones too |
| `npm run db:generate` | Creates a migration from `src/db/schema.ts` |
| `npm run db:migrate` | Applies pending migrations |
| `npm run db:seed` | Loads the example data; with `-- --reset` it creates it again |

## Languages

The site is in English until someone chooses another language in the header. The choice is stored in a cookie (`sl_lang`). The interface is translated; what each person writes stays in their language. Badges, social images and what search engines read are always in English.

To add a language:

1. Put it in `src/lib/locales.ts`.
2. Copy `messages/en.ts`, for example as `messages/it.ts`, and translate the texts. Do the same in `messages/legal`. TypeScript and `npm test` warn you if any is missing.
3. Register it in `src/lib/i18n.ts`, `src/lib/legal.ts` and `cloudflare/src/unavailable.ts`.

To change the default language, edit `DEFAULT_LOCALE` in `src/lib/locales.ts`.

## Usage limits

They're stored in PostgreSQL, so they work with several instances.

| Action | Limit |
| --- | --- |
| Sign in | 8 attempts every 15 minutes per IP and account, and 50 per account |
| Create accounts | 10 per hour and IP |
| Sign in with GitHub or GitLab | 30 every 15 minutes per IP |
| Publish games or ideas | 10 of each per hour |
| Upload images | 60 per hour |
| Write feedback or contributions | 30 per hour |
| Vote and save | 200 per hour |
| Report | 20 per hour |

## Publish it on your own server

- Put a reverse proxy with HTTPS in front that adds `X-Forwarded-For` and keeps `Host`. The attempt limit uses that IP.
- Set `APP_URL` with `https://` so cookies are marked as `Secure`.
- Limit request size to 6 MB in the proxy.
- Change `POSTGRES_PASSWORD` before the first start.

Every variable is explained in [`.env.example`](.env.example).

## Contribute

Read [CONTRIBUTING.md](CONTRIBUTING.md). [MIT](LICENSE) license.
