# RAO-TECH Stock Management

## Setup

1. Install dependencies: `npm run install:all`
2. Copy `.env.example` to `server/.env` and configure MongoDB.
3. Start MongoDB.
4. Start the app: `npm run dev`
5. Open `http://localhost:5173`.

Initial administrator setup is only available when no administrator exists. Send `POST /api/auth/setup` with the setup token, username, email, and password, or use the setup screen shown by the app.

## Production

Set `NODE_ENV=production`, a real `SESSION_SECRET`, `MONGODB_URI`, and `FRONTEND_ORIGIN`. Serve the frontend and API over HTTPS. Build with `npm run build`, then start the API with `npm start`.
