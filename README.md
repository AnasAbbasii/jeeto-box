# Jeeto Box!

Pakistani comic-book multiplayer mystery-box party game where the TV/laptop acts as the main stage and players join via QR code on their smartphones.

## Local Development (Same Wi-Fi)

```bash
npm install
npm start
```

- Main TV screen: `http://localhost:8000`
- Mobile controller: scan the QR code on the TV screen from any phone on the same Wi-Fi network.

## Production Deployment

- **Frontend (Static):** Hosted on **Netlify** (`npm run build` -> `dist/`).
- **Multiplayer Backend (Express + Socket.IO):** Requires a persistent Node.js host (e.g., Render, Railway, or Fly.io) running `node server.js`.

### Environment Variables

See `.env.example`:
- `BACKEND_URL` (Netlify build env): Public URL of the deployed Socket.IO backend.
- `PUBLIC_APP_URL` (Netlify build env): Public URL of the Netlify site (used for QR codes).
- `ALLOWED_ORIGIN` (Backend env): Allowed frontend origin(s) for CORS.
