import { educationalGames } from '../src/data/educationalGames.ts';

const games = new Set(educationalGames.map(({ slug }) => slug));
const voterId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const totalsQuery = 'SELECT game, COUNT(*) AS votes FROM ballots GROUP BY game';
const voteQuery = 'SELECT game FROM ballots WHERE voter = ?';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const allowedOrigin = origin === 'https://techonplay.com.br' ||
      Boolean(env.DEV_ORIGIN && origin === env.DEV_ORIGIN);
    const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (allowedOrigin) headers['Access-Control-Allow-Origin'] = origin;
    const json = (body, status = 200) => Response.json(body, { status, headers });

    if (url.pathname !== '/votes') return json({ error: 'Not found' }, 404);
    if (origin && !allowedOrigin) return json({ error: 'Forbidden origin' }, 403);
    if (request.method === 'OPTIONS' && allowedOrigin) {
      return new Response(null, {
        status: 204,
        headers: {
          ...headers,
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }
    if (request.method !== 'GET' && request.method !== 'POST') {
      return json({ error: 'Method not allowed' }, 405);
    }

    try {
      const totalsStatement = env.DB.prepare(totalsQuery);
      if (request.method === 'POST') {
        if (!allowedOrigin) return json({ error: 'Forbidden origin' }, 403);
        const ballot = await request.json().catch(() => null);
        if (typeof ballot?.voter !== 'string' || !voterId.test(ballot.voter) || !games.has(ballot.game)) {
          return json({ error: 'Invalid ballot' }, 400);
        }
        // The primary key keeps retries and concurrent submissions from counting twice.
        const [, vote, totals] = await env.DB.batch([
          env.DB.prepare('INSERT INTO ballots (voter, game) VALUES (?, ?) ON CONFLICT(voter) DO NOTHING')
            .bind(ballot.voter, ballot.game),
          env.DB.prepare(voteQuery).bind(ballot.voter),
          totalsStatement,
        ]);
        return json(result(vote.results[0], totals.results));
      }

      const voter = url.searchParams.get('voter');
      if (voter === null) return json(result(undefined, (await totalsStatement.all()).results));
      if (!voterId.test(voter)) return json({ error: 'Invalid voter' }, 400);
      const [vote, totals] = await env.DB.batch([env.DB.prepare(voteQuery).bind(voter), totalsStatement]);
      return json(result(vote.results[0], totals.results));
    } catch (error) {
      console.error('Game vote database error', error);
      return json({ error: 'Voting unavailable' }, 503);
    }
  },
};

function result(vote, totals) {
  return {
    vote: vote?.game ?? null,
    totals: Object.fromEntries(totals.map(({ game, votes }) => [game, votes])),
  };
}
