/** Read connections: of, complete. */
import type { Pool } from 'pg';
import type {
  Connection,
  FullConnection,
  GitHubLink,
  PulseLink,
} from '#contracts/ports/accounts/connections.ts';

export async function of(pool: Pool, userId: string): Promise<Connection> {
  const { rows } = await pool.query(
    `select u.id, p.url, p.project_id, p.project_name, p.person_id, p.person_name,
            g.installation_id, g.repository_id, g.owner, g.repo
     from users u
     left join pulse_links p on u.id = p.user_id
     left join github_links g on u.id = g.user_id
     where u.id = $1`,
    [userId],
  );
  const row = rows[0];
  if (!row) return { userId, pulse: null, github: null };
  const pulse = row.url ? convertPulse(row) : null;
  const github = row.installation_id ? convertGitHub(row) : null;
  return { userId, pulse, github };
}

export async function complete(pool: Pool): Promise<FullConnection[]> {
  const { rows } = await pool.query(
    `select u.id, p.url, p.project_id, p.project_name, p.person_id, p.person_name,
            g.installation_id, g.repository_id, g.owner, g.repo
     from users u
     inner join pulse_links p on u.id = p.user_id
     inner join github_links g on u.id = g.user_id
     where u.role is not null and u.active = true
     order by u.id`,
  );
  return rows.map((row) => ({
    userId: row.id,
    pulse: convertPulse(row),
    github: convertGitHub(row),
  }));
}

type Row = {
  url: string;
  project_id: string;
  project_name: string;
  person_id: string;
  person_name: string;
  installation_id: string | null;
  repository_id: string | null;
  owner: string;
  repo: string;
};

function convertPulse(row: Row): PulseLink {
  return {
    url: row.url,
    projectId: row.project_id,
    projectName: row.project_name,
    personId: row.person_id,
    personName: row.person_name,
  };
}

function convertGitHub(row: Row): GitHubLink {
  return {
    installationId: Number(row.installation_id),
    repositoryId: Number(row.repository_id),
    owner: row.owner,
    repo: row.repo,
  };
}
