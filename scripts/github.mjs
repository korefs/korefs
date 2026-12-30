// Keep only aggregate counts and the public calendar's five intensity levels.
export async function fetchStats(login) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('Set GITHUB_TOKEN to refresh, or use npm run build for the saved data.');

  async function github(path, body) {
    const response = await fetch('https://api.github.com' + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status} for ${path}`);
    return response.json();
  }

  async function contributions(fields) {
    const { data, errors } = await github('/graphql', {
      query: `query($login: String!) { user(login: $login) { ${fields} } }`,
      variables: { login },
    });
    if (errors?.length || !data?.user) {
      throw new Error(errors?.map(e => `${e.path?.join('.')}: ${e.message}`).join(', ') || 'Profile unavailable');
    }
    return data.user;
  }

  // Gists are not available through the GraphQL connection with an Actions token.
  // The public user endpoint already includes their count.
  const userPath = '/users/' + encodeURIComponent(login);
  const [profile, { contributionsCollection }] = await Promise.all([
    github(userPath),
    contributions(`
      contributionsCollection {
        contributionYears
        contributionCalendar { totalContributions weeks { contributionDays { weekday contributionLevel } } }
      }
    `),
  ]);
  const { contributionYears, contributionCalendar } = contributionsCollection;
  const byYear = await contributions(contributionYears.map(year => `
    year${year}: contributionsCollection(from: "${year}-01-01T00:00:00Z", to: "${year}-12-31T23:59:59Z") {
      totalCommitContributions
    }`).join('\n'));

  let stars = 0;
  for (let page = 1; ; page++) {
    const repos = await github(`${userPath}/repos?type=owner&per_page=100&page=${page}`);
    for (const repo of repos) {
      if (!repo.private) stars += repo.stargazers_count;
    }
    if (repos.length < 100) break;
  }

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
    stars, repos: profile.public_repos, followers: profile.followers, gists: profile.public_gists,
    contributions: contributionCalendar.totalContributions, weeks,
  };
}
