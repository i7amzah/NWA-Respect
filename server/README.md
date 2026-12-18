# NWA CLIMB Multiplayer Server

A separate Node.js + Socket.IO service for the NWA CLIMB browser game.

## Local run

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env`.
3. Set `CLIENT_ORIGINS` to the exact GitHub Pages origin.
4. Run `npm install`, then `npm start`.
5. Health check: `/health`.

## Deploy

Create a new Web Service on Render (or another Node.js host), set the root directory to `server`, build command to `npm install`, and start command to `npm start`. Add the environment variables from `.env.example`. Use the HTTPS/WSS URL supplied by the host.

## Important deployment notes

- Do not commit `.env`, passwords, bcrypt hashes, or hosting credentials.
- The browser must connect to the server over HTTPS/WSS.
- Private rooms are not returned by `list-public-rooms`; clients join by room name and password. The internal room identifier is never returned to the browser.
- Passwords are hashed with bcryptjs on the server. The browser must never receive the hash.
- Join attempts are limited to five failures per IP and room per ten-minute window.
- Room state is currently in memory. A server restart clears rooms and bans. Add Redis or a database before production use if room persistence is required.
- The movement relay currently clamps input and position values but is NOT yet a complete authoritative physics/collision simulation. Do not advertise anti-cheat as complete until the shared map and collision rules are enforced on the server.
- Chat messages are limited to 240 characters and rate-limited per player. The current filter does not include a maintained moderation list or reporting workflow.
- The browser client now connects to `https://nwa-respect.onrender.com` over HTTPS/WSS. No server secret is stored in the browser.


## Current client features

- Desktop/laptop-only game client; touch controls remain disabled.
- Private rooms use a room name and password; passwords are bcrypt-hashed server-side.
- Multiplayer position relay, race start/finish events, room chat, and basic host actions (kick, ban, password change, close room).
- Streamer mode can mask player names in room and chat displays.

## Remaining production work

- Rooms and bans are held in process memory and disappear after a server restart; configure a persistent database/Redis before relying on long-lived rooms.
- Movement is relayed with bounds checks but is not authoritative physics/collision validation. Anti-cheat is not complete.
- Chat moderation/reporting needs a real moderation policy and tooling.
- Test two real browser sessions after the latest Render deployment before announcing multiplayer as live.
