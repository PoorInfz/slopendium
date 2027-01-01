# Contributing to Slopendium

Thanks for lending a hand. A one-line fix is as welcome as a new feature.

## Before writing code

- **Bugs:** open an issue with what you did, what you expected and what happened. If it's a security problem, don't make it public: write privately to whoever maintains the repository.
- **Big ideas:** tell us about them in an issue first, so nobody works for nothing.

## Set up your environment

Follow "Start locally" in the [README](README.md). For the tests that use a database, create a separate one with "test" in its name:

```sh
docker compose exec db createdb -U slopendium slopendium_test
export TEST_DATABASE_URL="postgres://slopendium:changethispassword@localhost:5432/slopendium_test"
DATABASE_URL="$TEST_DATABASE_URL" npm run db:migrate
npm test
```

Without `TEST_DATABASE_URL`, only the tests that don't need it are run.

## Before sending your change

```sh
npm run format && npm run typecheck && npm run lint && npm test && npm run build
```

## Where things are

| Folder                           | Contents                                          |
| -------------------------------- | ------------------------------------------------- |
| `src/app`                        | Pages and routes                                  |
| `src/components`                 | Interface, by area of the site                    |
| `src/server`                     | Queries and actions. Permissions are checked here |
| `src/lib/validation`             | Zod schemas, shared by the form and the server    |
| `src/db/schema.ts` and `drizzle` | Tables and migrations                             |
| `messages`                       | Every visible text                                |
| `cloudflare`                     | Publishing on Cloudflare                          |
| `server`                         | Installer for your own server                     |
| `test`                           | Tests                                             |

## House rules

- **Language:** code, comments, documentation and commit messages are in English.
- **Texts:** they go in `messages`, never in the components, and in every language. `messages/en.ts` is the reference. In normal components use `useDictionary()` from `#dictionary`; in `async` ones, `await getDictionary()`. Dates and numbers always take the `locale`. If you aren't fluent in a language, say so in your change and someone will review it.
- **Permissions and limits:** every action that writes goes through `withUser` (or checks session, permission and `rateLimit`). Hiding a button protects nothing.
- **User data:** it's validated with Zod on the server. Links go through `optionalUrl` and Markdown through the `Markdown` component.
- **Counters:** they're recalculated inside a transaction that locks the row, never added up by hand.
- **Database:** change `src/db/schema.ts` and run `npm run db:generate -- --name what_it_does`. Don't change what an already published migration does.
- **Accessibility:** everything can be used with a keyboard, with a screen reader and with reduced motion.
- **Artwork:** the boxes, cartridges and cassettes are original designs. Don't add other people's logos or characters.

By sending a change you agree to it being published under the [MIT license](LICENSE).
