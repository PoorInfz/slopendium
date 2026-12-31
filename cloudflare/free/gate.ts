// Une pages.dev con el servidor por el túnel privado (Workers VPC). No tiene
// dirección propia: solo lo llama pages.ts.
type Env = { SERVER: Fetcher };

export default {
  fetch: (request, env) => env.SERVER.fetch(new Request(request.url.replace(/^https:/, "http:"), request)),
} satisfies ExportedHandler<Env>;
