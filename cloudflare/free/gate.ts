// Connects pages.dev to the server through the private tunnel (Workers VPC). It has no
// address of its own: only pages.ts calls it.
type Env = { SERVER: Fetcher };

export default {
  fetch: (request, env) => env.SERVER.fetch(new Request(request.url.replace(/^https:/, "http:"), request)),
} satisfies ExportedHandler<Env>;
