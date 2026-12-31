export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { watchRepos } = await import("./server/repo-stats");
  watchRepos();
}
