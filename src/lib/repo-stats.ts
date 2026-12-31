export type RepoStats = {
  stars: number;
  // En GitHub, el total incluye también las pull requests abiertas.
  openIssues: number;
  lastActivityAt: string | null;
  starterIssues: { title: string; url: string }[];
};
