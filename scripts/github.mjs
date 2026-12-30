// Keep only aggregate counts and the public calendar's five intensity levels.
export async function fetchStats(login) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('Set GITHUB_TOKEN to refresh, or use npm run build for the saved data.');

  async function user(fields, cursor = undefined) {
    const pagination = cursor === undefined ? '' : ', $cursor: String';
    const response = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({
        query: `query($login: String!${pagination}) { user(login: $login) { ${fields} } }`,
        variables: { login, cursor },
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`);
    const { data, errors } = await response.json();
    if (errors?.length || !data?.user) throw new Error(errors?.[0]?.message ?? 'Profile unavailable');
    return data.user;
  }

  const profile = await user(`
    followers { totalCount }
    gists(privacy: PUBLIC) { totalCount }
    contributionsCollection {
      contributionYears
      contributionCalendar { totalContributions weeks { contributionDays { weekday contributionLevel } } }
    }
  `);
  const { contributionYears, contributionCalendar } = profile.contributionsCollection;
  const byYear = await user(contributionYears.map(year => `
    year${year}: contributionsCollection(from: "${year}-01-01T00:00:00Z", to: "${year}-12-31T23:59:59Z") {
      totalCommitContributions
    }`).join('\n'));

  let cursor = null, stars = 0, repos = 0;
  do {
    const { repositories } = await user(`
      repositories(privacy: PUBLIC, ownerAffiliations: OWNER, first: 100, after: $cursor) {
        nodes { stargazerCount }
        pageInfo { endCursor hasNextPage }
      }`, cursor);
    for (const repo of repositories.nodes) {
      stars += repo.stargazerCount;
      repos++;
    }
    cursor = repositories.pageInfo.hasNextPage ? repositories.pageInfo.endCursor : null;
  } while (cursor);

  const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
  const weeks = contributionCalendar.weeks.map(({ contributionDays }) => {
    const days = Array(7).fill('-');
    for (const day of contributionDays) {
      const level = levels.indexOf(day.contributionLevel);
      if (level < 0) throw new Error('Unknown contribution level');
      days[day.weekday] = level;
    }
    return days.join('');
  });
  return {
    commits: Object.values(byYear).reduce((sum, year) => sum + year.totalCommitContributions, 0),
    stars, repos, followers: profile.followers.totalCount, gists: profile.gists.totalCount,
    contributions: contributionCalendar.totalContributions, weeks,
  };
}
