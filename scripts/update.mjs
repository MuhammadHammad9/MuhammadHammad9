// Runs in GitHub Actions. Counts waiting requests, refreshes the contribution data and redraws both pictures.
//   node scripts/update.mjs          count and redraw
//   node scripts/update.mjs reply    answer and close the issues that were just counted
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { addTap, live, podsFor, renderCluster, DAILY_LIMIT } from './cluster.mjs';
import { renderActivity } from './activity.mjs';

const { GITHUB_TOKEN, GITHUB_REPOSITORY = '', GITHUB_API_URL = 'https://api.github.com', GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql' } = process.env;
const owner = GITHUB_REPOSITORY.split('/')[0];
const file = (p) => new URL('../' + p, import.meta.url);
const load = (p) => JSON.parse(readFileSync(file(p), 'utf8'));
const repliesPath = join(process.env.RUNNER_TEMP ?? tmpdir(), 'replies.json');

async function api(url, init = {}) {
  const res = await fetch(url, { ...init, headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'content-type': 'application/json', 'user-agent': 'profile-readme' } });
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${url} answered ${res.status}`);
  return res.json();
}

async function countRequests(state) {
  const open = await api(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/issues?state=open&sort=created&direction=asc&per_page=100`);
  const replies = [];
  for (const issue of open) {
    if (issue.pull_request || issue.title.trim().toLowerCase() !== 'tap') continue;
    let limited = false;
    if (issue.number > state.last) { // already counted if an earlier run stopped before closing it
      const result = addTap(state, issue.user.login, Date.now());
      state = { ...result.state, last: issue.number };
      limited = !result.ok;
    }
    replies.push({ number: issue.number, limited });
  }
  const n = live(state.taps, Date.now()).length;
  writeFileSync(repliesPath, JSON.stringify(replies.map((r) => ({
    number: r.number,
    body: r.limited
      ? `That is ${DAILY_LIMIT} requests from you today, which is the limit. Come back tomorrow and hit it again.`
      : `Counted. The cluster has taken ${n} ${n === 1 ? 'request' : 'requests'} this week and is running ${podsFor(n)} pods.\n\nThe picture on [the profile](https://github.com/${owner}) can take about five minutes to refresh.`,
  }))));
  return state;
}

async function contributions() {
  const query = 'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}';
  const { data } = await api(GITHUB_GRAPHQL_URL, { method: 'POST', body: JSON.stringify({ query, variables: { login: owner } }) });
  const cal = data.user.contributionsCollection.contributionCalendar;
  const level = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
  return { total: cal.totalContributions, days: cal.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount, level: level[d.contributionLevel] })) };
}

if (process.argv[2] === 'reply') {
  const replies = existsSync(repliesPath) ? JSON.parse(readFileSync(repliesPath, 'utf8')) : [];
  for (const { number, body } of replies) {
    const issue = `${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/issues/${number}`;
    await api(`${issue}/comments`, { method: 'POST', body: JSON.stringify({ body }) });
    await api(issue, { method: 'PATCH', body: JSON.stringify({ state: 'closed', state_reason: 'completed' }) });
  }
  console.log(`Answered ${replies.length}`);
} else {
  let cluster = load('data/cluster.json');
  let activity = load('data/activity.json');
  if (GITHUB_TOKEN) {
    cluster = await countRequests(cluster);
    try { activity = await contributions(); } catch (e) { console.warn(`Kept the last contribution data: ${e.message}`); }
  }
  cluster.taps = live(cluster.taps, Date.now());
  writeFileSync(file('data/cluster.json'), JSON.stringify(cluster, null, 1) + '\n');
  writeFileSync(file('data/activity.json'), JSON.stringify(activity) + '\n');
  const now = Date.now();
  writeFileSync(file('assets/cluster-mobile.svg'), renderCluster(cluster, now, 'dark', true));
  writeFileSync(file('assets/activity-mobile.svg'), renderActivity(activity, 'dark', true));
  for (const theme of ['dark', 'light']) {
    writeFileSync(file(`assets/cluster-${theme}.svg`), renderCluster(cluster, now, theme, false));
    writeFileSync(file(`assets/activity-${theme}.svg`), renderActivity(activity, theme, false));
  }
  console.log(`${cluster.taps.length} requests this week, ${podsFor(cluster.taps.length)} pods`);
}
