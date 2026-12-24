# Rally Lab private rooms

Open [Multiplayer](https://tabletrex.in/play#multiplayer), select singles or doubles, choose a score limit and create a room. Guests enter the code or open the invite link. All players must ready up. The host can choose a doubles partner once all four seats are filled. Changing teams resets readiness.

The static game connects to the separate Cloudflare Worker at `/rally-live/*`. The Worker issues a random six-character code and routes WebSockets to a Durable Object for that code. The gameplay loop advances the shared simulation and broadcasts frames at 25 Hz. The browser interpolates those frames. Only the player whose turn it is can drive or serve. Players move sideways with the pointer, touch or arrow keys. Height and the toss are assisted. An idle serve starts after 12 seconds.

Rooms exist in memory. Refreshing the same tab restores the seat with a session token. A detected disconnect pauses play and reserves the seat for 25 seconds. Leaving returns the others to the lobby. The next connected player takes over when the host leaves. Idle rooms expire after 15 minutes. A Worker restart can end active rooms.

## Local checks

From the repository root, run the Worker with Wrangler 4 and keep it open for the room check.

```powershell
npx wrangler dev --config worker-rally/wrangler.jsonc --ip 127.0.0.1 --port 8791
```

In another terminal, run these commands with the site's dependencies installed.

```powershell
node --test worker-rally/match.test.mjs tableterex/scripts/kai.test.mjs tableterex/scripts/rally.test.mjs
node tableterex/scripts/room-check.cjs
```

The browser uses its own origin for WebSockets. A development proxy must forward `/rally-live/*` upgrades and preserve the Host and Origin headers. Deploy the Worker separately from the static Pages build when its code or shared physics change. The Worker config scopes it to Rally Lab and leaves the telemetry endpoints alone.
