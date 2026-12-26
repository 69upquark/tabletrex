# Rally Lab private rooms

Open [Multiplayer](https://tabletrex.in/play#multiplayer), choose Roguelike Combat (default) or Classic and select 1v1 or 2v2. Classic offers games to 5 or 11. Before readying up, each player can keep the standard ball, equip a base ball or fuse two. The first legal bounce on the receiving side applies the server’s chosen pace, height and lateral kick once. Returns use the standard ball. Guests use Join by code or open the invite link. All players must ready up. The host can choose a doubles partner once all four seats are filled. Changing teams resets readiness.

Doubles partners alternate hits on a 14% wider court. In Combat each team shares 75 HP per round and drafts a kit before each round. Partners alternate draft duty, with an automatic pick after 18 seconds. Each kit adds elemental serves, a perk and a rubber that replaces any previous rubber on that face. Arm a charge before serving, move to block, tap or press Space to smash and use F to flip. Two knockouts win the match. The room resolves all damage and starts each new round with full health.

In Combat, choose the second ball before locking your kit. It defaults to a second copy of the kit ball. On your serve, choose **Fuse balls**, preview a recipe and select **Fuse & arm**. The order matters. Fire followed by Ice makes Steam Burst, while Ice followed by Fire makes Thermal Shock. All eight bases can pair with themselves or another base. Fusing uses both charges and a let preserves the resulting ball. A rally win after four legal returns earns a new base ball if there is space in the four-slot pocket.

The static game connects to the separate Cloudflare Worker at `/rally-live/*`. The Worker issues a random six-character code and routes WebSockets to a Durable Object for that code. The gameplay loop advances the shared simulation and broadcasts frames at 25 Hz. Clients that join with `motion: 1` receive compact position and velocity updates between full game snapshots. The browser uses bounded prediction with the shared ball physics, measured connection delay and immediate local swing feedback. The server decides contacts and scoring. Only the player whose turn it is can drive or serve. Players move sideways with the pointer, touch or arrow keys. Hold steady to block. Flick sideways to aim, up to smash, diagonally up for a topspin loop or down to push. Tap or press Space to drive in Classic or smash in Combat. Height and the toss are assisted. An idle serve starts after 12 seconds, or 18 seconds in Combat when the server has at least two charges.

Rooms exist in memory. Refreshing the same tab restores the seat with a session token. A detected disconnect pauses play and reserves the seat for 25 seconds. Leaving returns the others to the lobby. The next connected player takes over when the host leaves. Idle rooms expire after 15 minutes. A Worker restart can end active rooms.

## Local checks

From the repository root, run the Worker with Wrangler 4 and keep it open for the room check.

```powershell
npx wrangler dev --config worker-rally/wrangler.jsonc --ip 127.0.0.1 --port 8791
```

In another terminal, run these commands with the site's dependencies installed.

```powershell
node --test worker-rally/*.test.mjs tableterex/scripts/*.test.mjs
node tableterex/scripts/room-check.cjs
```

The browser uses its own origin for WebSockets. A development proxy must forward `/rally-live/*` upgrades and preserve the Host and Origin headers. Deploy the Worker separately from the static Pages build when its code or shared physics change. The Worker config scopes it to Rally Lab and leaves the telemetry endpoints alone.
