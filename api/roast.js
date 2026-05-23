const MIMO_API_KEY = process.env.MIMO_API_KEY;
const MIMO_API_URL = process.env.MIMO_API_URL || 'https://api.xiaomimimo.com';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

const isApiKeyValid = MIMO_API_KEY && MIMO_API_KEY.length > 10 && !MIMO_API_KEY.includes('your_');

async function ghFetch(url) {
  const headers = { 'User-Agent': 'github-roaster-ai', Accept: 'application/vnd.github+json' };
  if (GITHUB_TOKEN) headers.Authorization = `token ${GITHUB_TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const err = new Error(`GitHub ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

async function fetchGitHubProfile(username) {
  const [profile, repos] = await Promise.all([
    ghFetch(`https://api.github.com/users/${username}`),
    ghFetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=10`),
  ]);

  const languages = {};
  let totalStars = 0;
  let totalForks = 0;

  repos.forEach((r) => {
    if (r.language) languages[r.language] = (languages[r.language] || 0) + 1;
    totalStars += r.stargazers_count;
    totalForks += r.forks_count;
  });

  return {
    username: profile.login,
    name: profile.name,
    bio: profile.bio,
    company: profile.company,
    location: profile.location,
    blog: profile.blog,
    avatar: profile.avatar_url,
    public_repos: profile.public_repos,
    followers: profile.followers,
    following: profile.following,
    created_at: profile.created_at,
    total_stars: totalStars,
    total_forks: totalForks,
    top_languages: Object.entries(languages).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k),
    recent_repos: repos.slice(0, 5).map((r) => ({
      name: r.name,
      description: r.description,
      language: r.language,
      stars: r.stargazers_count,
    })),
  };
}

async function roastWithMIMO(profile) {
  if (!isApiKeyValid) {
    return demoRoast(profile);
  }

  const prompt = buildRoastPrompt(profile);

  try {
    const res = await fetch(`${MIMO_API_URL}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${MIMO_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'mimo-chat',
        messages: [
          { role: 'system', content: 'You are a witty, sarcastic developer who roasts GitHub profiles. Be brutally funny but never cruel about personal traits. Focus on code habits, repo names, and dev clichés. Keep it under 200 words. Use emojis sparingly.' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.9,
        max_tokens: 500,
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!res.ok) {
      console.error('MiMo API non-200:', res.status);
      return demoRoast(profile);
    }

    const data = await res.json();
    return {
      roast: data.choices[0].message.content,
      mode: 'mimo',
    };
  } catch (err) {
    console.error('MiMo API error:', err.message);
    return demoRoast(profile);
  }
}

function buildRoastPrompt(p) {
  return `Roast this GitHub developer:

Username: ${p.username}
Name: ${p.name || 'no real name (mysterious)'}
Bio: ${p.bio || '(no bio — too cool for that)'}
Public repos: ${p.public_repos}
Followers: ${p.followers}
Following: ${p.following}
Total stars across recent repos: ${p.total_stars}
Account age: ${Math.floor((Date.now() - new Date(p.created_at)) / (365.25 * 24 * 60 * 60 * 1000))} years
Top languages: ${p.top_languages.join(', ') || 'none detected'}
Recent repos: ${p.recent_repos.map((r) => `"${r.name}" (${r.language || 'unknown'}, ${r.stars}⭐)${r.description ? ' — ' + r.description : ''}`).join('; ')}

Give me a brutally honest, hilarious roast. Reference specific repo names, language choices, and follower-to-following ratio if interesting. End with one backhanded compliment.`;
}

function demoRoast(p) {
  const lines = [];
  const yearsOld = Math.floor((Date.now() - new Date(p.created_at)) / (365.25 * 24 * 60 * 60 * 1000));
  const ratio = p.followers / Math.max(p.following, 1);

  lines.push(`Alright, let's talk about **${p.username}**.`);
  lines.push('');

  if (yearsOld > 5 && p.public_repos < 20) {
    lines.push(`${yearsOld} years on GitHub and only ${p.public_repos} public repos? Bro you've been "planning to start a side project" since 2019.`);
  } else if (p.public_repos > 50) {
    lines.push(`${p.public_repos} public repos? Half of those are forks of "awesome-lists" you starred at 2 AM and never opened again, aren't they.`);
  } else {
    lines.push(`${p.public_repos} repos in ${yearsOld} years. Pacing yourself. Respect.`);
  }

  if (ratio < 0.5 && p.following > 50) {
    lines.push(`Following ${p.following} people, only ${p.followers} follow back. The GitHub equivalent of liking everyone's LinkedIn posts hoping they notice.`);
  } else if (ratio > 5 && p.followers > 100) {
    lines.push(`${p.followers} followers, only following ${p.following}. Okay influencer, we see you.`);
  }

  if (p.top_languages.includes('JavaScript') && p.top_languages.includes('TypeScript')) {
    lines.push('JavaScript AND TypeScript in your top languages. Pick a side, the JS Foundation is watching.');
  } else if (p.top_languages[0] === 'Python') {
    lines.push('Python as #1 language. Let me guess — your last 3 repos are "ml-experiment", "scraper-v2", and "todo-cli". Predictable.');
  } else if (p.top_languages[0] === 'Rust') {
    lines.push('Rust as #1 language. Yes, we know. You\'ve told us.');
  } else if (p.top_languages[0] === 'Go') {
    lines.push('Go as primary. Built 4 microservices for a todo app, didn\'t you.');
  } else if (p.top_languages.length === 0) {
    lines.push('No detected language. Either you write pure HTML or all your repos are private "very secret projects" (they\'re not).');
  }

  if (p.recent_repos.length > 0) {
    const r = p.recent_repos[0];
    if (r.stars === 0) {
      lines.push(`Your most recent repo "${r.name}" has 0 stars. Even your alt account didn't star it.`);
    } else if (r.stars > 100) {
      lines.push(`"${r.name}" has ${r.stars} stars. Nice. Now do another one before everyone forgets.`);
    }
  }

  if (!p.bio) {
    lines.push('No bio. The "I let my code speak for itself" type. The code is also silent.');
  } else if (p.bio.toLowerCase().includes('passionate')) {
    lines.push('"Passionate" in the bio. Buddy you have one repo from 2022 called "test".');
  }

  lines.push('');
  lines.push(`But hey — at least you ship. Sort of. ${p.total_stars} total stars on recent repos says somebody noticed. Probably your mom. Keep going.`);

  return {
    roast: lines.join('\n'),
    mode: 'demo',
  };
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const { username } = req.body || {};
  if (!username || typeof username !== 'string' || !/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
    return res.status(400).json({ error: 'Invalid GitHub username' });
  }

  try {
    const profile = await fetchGitHubProfile(username);
    const result = await roastWithMIMO(profile);

    res.status(200).json({
      username: profile.username,
      avatar: profile.avatar,
      stats: {
        repos: profile.public_repos,
        followers: profile.followers,
        following: profile.following,
        stars: profile.total_stars,
        top_language: profile.top_languages[0] || null,
      },
      roast: result.roast,
      mode: result.mode,
      powered_by: 'Xiaomi MiMo',
    });
  } catch (err) {
    if (err.status === 404) {
      return res.status(404).json({ error: `GitHub user "${username}" not found` });
    }
    if (err.status === 403) {
      return res.status(429).json({ error: 'GitHub rate limit hit. Try again in a few minutes.' });
    }
    console.error('Roast error:', err.message);
    res.status(500).json({ error: 'Failed to roast. Try again.' });
  }
};
