# Smart Money Watcher

Autonomous loop for Base: polls `GET /api/smart-money/activity` (**$0.03**), dedupes tokens in memory, and runs `GET /api/pre-buy-check` (**$0.02**) on each new token. Stops for good once `MAX_SESSION_BUDGET_USDC` (default **$0.25**) would be exceeded, so it is safe to leave running.

## Quickstart

```bash
npm install && cp .env.example .env   # set X402_PRIVATE_KEY
npm start
```

## Output

```text
2026-12-22T17:46:00.000Z watcher started: budget $0.25, poll 300s
2026-12-22T17:46:01.200Z activity: 1 items, 1 new | spent $0.030/0.25
2026-12-22T17:46:02.900Z PASS DEGEN 0x4ed4e862860bed51a9570b96d89af5e1b0efefed signal=ACCUMULATION score=84 | Clean anti-bundler check (CLEAN, cluster 0.0%, fresh 29%); Strong token score (82/100 >= minScore 65)
```

Source response from `/api/smart-money/activity?hours=6&limit=25`:

```json
{
  "hours": 6,
  "count": 1,
  "activity": [
    { "symbol": "DEGEN", "address": "0x4ed4e862860bed51a9570b96d89af5e1b0efefed", "score": 84, "launchpad": "Clanker", "detected_at": "2026-12-22T17:45:00.000Z", "signal": "ACCUMULATION" }
  ]
}
```

## Budget math

Each poll costs $0.03 plus $0.02 per new token. With the default $0.25 budget and 5 min polling, a quiet session lasts about 40 minutes; raise `MAX_SESSION_BUDGET_USDC` or `POLL_SECONDS` to taste. The seen set lives in memory and resets on restart.

## Plug in execution

Replace the `// Hook:` line in `index.mjs` with your buy call, or import `shouldBuyToken` from [`../base-prebuy-guard`](../base-prebuy-guard) for stricter checks.
