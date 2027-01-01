export type RepoStats = {
  stars: number;
  // On GitHub, the total also includes open pull requests.
  openIssues: number;
  lastActivityAt: string | null;
  starterIssues: { title: string; url: string }[];
};
