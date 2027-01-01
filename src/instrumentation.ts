export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const [{ watchRepos }, { watchRoblox }] = await Promise.all([
    import("./server/repo-stats"),
    import("./server/roblox-stats"),
  ]);
  watchRepos();
  watchRoblox();
}
