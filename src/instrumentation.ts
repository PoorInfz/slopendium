export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const [{ watchRepos }, { watchRoblox }, { watchSteam }] = await Promise.all([
    import("./server/repo-stats"),
    import("./server/roblox-stats"),
    import("./server/steam-stats"),
  ]);
  watchRepos();
  watchRoblox();
  watchSteam();
}
