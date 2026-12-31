type RepoLinks = { issues: string; pullRequests: string } | null;

// Rutas conocidas de cada servicio. Con cualquier otro no se inventa ninguna.
export function repoLinks(repoUrl: string | null): RepoLinks {
  if (!repoUrl) return null;
  const { hostname, origin, pathname } = new URL(repoUrl);
  const base = origin + pathname.replace(/\/+$/, "").replace(/\.git$/, "");
  if (hostname === "github.com" || hostname === "codeberg.org") {
    return { issues: `${base}/issues`, pullRequests: `${base}/pulls` };
  }
  if (hostname === "gitlab.com") {
    return { issues: `${base}/-/issues`, pullRequests: `${base}/-/merge_requests` };
  }
  return null;
}
