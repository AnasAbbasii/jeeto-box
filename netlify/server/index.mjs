import gameServer from "../../server/game-server.js";

// Exported without listen(): Netlify routes requests and WebSocket upgrades to it.
export default gameServer.server;

export const config = {
  path: ["/socket.io/*", "/api/qr"],
  // Rooms live in memory, so every player must reach the same instance.
  scale: { min: 0, max: 1 }
};
