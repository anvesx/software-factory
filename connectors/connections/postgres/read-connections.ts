/** Reads what a person has connected: their Pulse project and their repos. */
import type { Pool } from 'pg';
import type {
  Connection,
  FullConnection,
  PulseLink,
} from '#contracts/ports/accounts/connections.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';

export async function of(pool: Pool, userId: string): Promise<Connection> {
  const pulse = await pool.query<PulseRow>(`select * from pulse_links where user_id = $1`, [
    userId,
  ]);
  const repos = await pool.query<RepoRow>(
    `select * from github_links where user_id = $1 order by owner, repo`,
    [userId],
  );
  const link = pulse.rows[0];
  return { userId, pulse: link ? toPulse(link) : null, repos: repos.rows.map(toRepo) };
}

type PulseRow = {
  user_id: string;
  url: string;
  project_id: string;
  project_name: string;
  person_id: string;
  person_name: string;
};

type RepoRow = {
  user_id: string;
  installation_id: string;
  repository_id: string;
  owner: string;
  repo: string;
  parent_branch: string;
};

function toPulse(row: PulseRow): PulseLink {
  return {
    url: row.url,
    projectId: row.project_id,
    projectName: row.project_name,
    personId: row.person_id,
    personName: row.person_name,
  };
}

function toRepo(row: RepoRow): GitHubLink {
  return {
    installationId: Number(row.installation_id),
    repositoryId: Number(row.repository_id),
    owner: row.owner,
    repo: row.repo,
    parentBranch: row.parent_branch,
  };
}

export async function complete(pool: Pool): Promise<FullConnection[]> {
  // One row for each repo, so a person with three repos comes back three times.
  const { rows } = await pool.query<PulseRow & RepoRow>(
    `select p.*, g.installation_id, g.repository_id, g.owner, g.repo, g.parent_branch
     from users u
     inner join pulse_links p on u.id = p.user_id
     inner join github_links g on u.id = g.user_id
     where u.role is not null and u.active = true
     order by u.id, g.owner, g.repo`,
  );
  const people = Map.groupBy(rows, (row) => row.user_id);
  return [...people].flatMap(([userId, [first, ...rest]]) =>
    first ? { userId, pulse: toPulse(first), repos: [toRepo(first), ...rest.map(toRepo)] } : [],
  );
}
