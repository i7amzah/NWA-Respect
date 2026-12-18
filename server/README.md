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
- The basic chat filter is a placeholder. Replace the sample word list with a maintained moderation list and add reporting/rate limiting before public launch.
- The existing browser client still uses its previous Supabase Realtime flow. Switch it to this server only after the service has been deployed and its public WSS endpoint is configured; do not put a server secret in `nwa-config.js`.
