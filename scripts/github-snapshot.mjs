// Saves a snapshot of the public GitHub profile in src/content/github.json, which the
// "open source" section of the home page reads. Run it by hand before a release:
//   npm run github
// It uses the GitHub CLI (`gh`), already logged in, because the contribution calendar
// is only available through the GraphQL API, which needs a token.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const LOGIN = "phpeitor";
// Copies of other people's work and this site itself are left out of the top list.
const SKIP = new Set(["portfolio-vue", "portfolio-next", "phpeitor"]);

const query = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    }
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, first: 100, orderBy: {field: STARGAZERS, direction: DESC}) {
      totalCount
      nodes {
        name description url stargazerCount forkCount isFork
        primaryLanguage { name color }
        languages(first: 8, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name color } } }
      }
    }
  }
}`;

const raw = execFileSync("gh", ["api", "graphql", "-f", `query=${query}`, "-f", `login=${LOGIN}`], {
  encoding: "utf8",
});
const user = JSON.parse(raw).data.user;
const repos = user.repositories.nodes;

// Bytes of code per language, own repositories only.
const bytes = new Map();
for (const repo of repos.filter((r) => !r.isFork)) {
  for (const { size, node } of repo.languages.edges) {
    const entry = bytes.get(node.name) ?? { name: node.name, color: node.color ?? "#999999", size: 0 };
    entry.size += size;
    bytes.set(node.name, entry);
  }
}
const total = [...bytes.values()].reduce((sum, l) => sum + l.size, 0);
const sorted = [...bytes.values()].sort((a, b) => b.size - a.size);
const top = sorted.slice(0, 6).map((l) => ({ name: l.name, color: l.color, share: l.size / total }));
const rest = 1 - top.reduce((sum, l) => sum + l.share, 0);
const languages = rest > 0.005 ? [...top, { name: "other", color: "#b9b2a6", share: rest }] : top;

const snapshot = {
  login: LOGIN,
  url: `https://github.com/${LOGIN}`,
  takenAt: new Date().toISOString().slice(0, 10),
  publicRepos: user.repositories.totalCount,
  stars: repos.reduce((sum, r) => sum + r.stargazerCount, 0),
  contributions: user.contributionsCollection.contributionCalendar.totalContributions,
  // One number per day, oldest first, weeks starting on Sunday (as GitHub draws them).
  weeks: user.contributionsCollection.contributionCalendar.weeks.map((w) => ({
    start: w.contributionDays[0].date,
    days: w.contributionDays.map((d) => d.contributionCount),
  })),
  languages: languages.map((l) => ({ ...l, share: Math.round(l.share * 1000) / 1000 })),
  repos: repos
    .filter((r) => !r.isFork && !SKIP.has(r.name))
    .slice(0, 4)
    .map((r) => ({
      name: r.name,
      description: r.description ?? "",
      url: r.url,
      stars: r.stargazerCount,
      forks: r.forkCount,
      language: r.primaryLanguage,
    })),
};

writeFileSync(new URL("../src/content/github.json", import.meta.url), JSON.stringify(snapshot, null, 2) + "\n");
console.log(
  `github.json: ${snapshot.contributions} contributions, ${snapshot.publicRepos} repos, ${snapshot.stars} stars`,
);
