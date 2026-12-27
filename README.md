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

Everything runs in one Netlify project:

- **Frontend (static):** `npm run build` -> `dist/`.
- **Multiplayer backend (Express + Socket.IO):** Netlify Server, from `netlify/server/index.mjs`. It handles `/socket.io/*` and `/api/qr`.

Both `npm start` and Netlify use the same game code in `server/game-server.js`.

Rooms are kept in memory. A game in progress ends if the backend restarts, for example when a new version is deployed. The TV then shows a new QR code.

### Environment Variables

None are required on Netlify. See `.env.example` for the optional ones:
- `BACKEND_URL` (build): Defaults to the site's own address on Netlify. Set it only to use a backend hosted elsewhere (`node server.js` on a persistent Node.js host).
- `PUBLIC_APP_URL` (build): Address used in QR codes. Defaults to the address the TV screen is opened on.
- `ALLOWED_ORIGIN` (backend): Allowed frontend origin(s) for CORS. Only useful when the backend is hosted elsewhere.
