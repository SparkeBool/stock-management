# RAO-TECH Stock Management

## Setup

1. Install dependencies: `npm run install:all`
2. Copy `.env.example` to `server/.env` and configure MongoDB.
3. Start MongoDB.
4. Start the app: `npm run dev`
5. Open `http://localhost:5173`.

Initial administrator setup is only available when no administrator exists. Send `POST /api/auth/setup` with the setup token, username, email, and password, or use the setup screen shown by the app.

## Production

Set `NODE_ENV=production`, a real `SESSION_SECRET`, `MONGODB_URI`, and `FRONTEND_ORIGIN`. `FRONTEND_ORIGIN` must be the frontend's HTTPS origin (a trailing slash is accepted). Production session cookies are `Secure` and `SameSite=None`, so the frontend and API must be served over HTTPS.

For a separately hosted frontend/API, copy `client/.env.example` to `client/.env.production` and set `VITE_API_URL` to the API base URL, including `/api` (for example, `https://api.example.com/api`). Vite embeds this value in the frontend build, so it is configuration—not a secret. Build with `npm run build`, then start the API with `npm start`.

When deploying only the `server` folder, leave `NODE_ENV=production` enabled but do not expect the server to serve the frontend. The server will run as an API-only deployment and will not attempt to read a missing `client/dist` directory. Deploy the frontend separately and set `FRONTEND_ORIGIN` to its HTTPS origin.
