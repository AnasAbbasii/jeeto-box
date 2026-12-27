// Express + Socket.IO game backend. It never calls listen(), so it can be started by
// server.js (local Wi-Fi / any Node host) or by netlify/server/index.mjs (Netlify Server).
const express = require("express");
const http = require("http");
const os = require("os");
const crypto = require("crypto");
const { Server } = require("socket.io");
const QRCode = require("qrcode");
const { GameEngine } = require("../js/game.js");

const PORT = Number(process.env.PORT) || 8000;
const MAX_PLAYERS = 5;
const MIN_PLAYERS = 2;
const DEFAULT_PUBLIC_APP_URL = "https://jeeto-box.netlify.app";
const MASCOTS = ["panda", "fox", "monkey", "rabbit", "bear"];
const SOCH_LO_LINES = [
  "OYE! SOCH LO... ANDAR KUCH BHI HO SAKTA HAI!",
  "SOCH LO! Baad mein mujhe blame mat karna!",
  "PAKKA? Baad mein mat kehna Haye Allah!"
];

const ENV_ORIGINS = (process.env.ALLOWED_ORIGIN || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const ALLOWED_ORIGINS = ENV_ORIGINS.length
  ? ENV_ORIGINS
  : [process.env.URL || DEFAULT_PUBLIC_APP_URL];

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: (origin, cb) => {
      if (!origin || /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(origin)) {
        return cb(null, true);
      }
      if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
      return cb(new Error("CORS not allowed"));
    },
    methods: ["GET", "POST"]
  }
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

function getLanIp() {
  if (process.env.HOST_IP) return process.env.HOST_IP.trim();
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        const isPrivate =
          net.address.startsWith("192.168.") ||
          net.address.startsWith("10.") ||
          /^172\.(1[6-9]|2\d|3[01])\./.test(net.address);
        const isVirtual = /vEthernet|VirtualBox|VMware|WSL|Hyper-V/i.test(name);
        candidates.push({ address: net.address, score: (isPrivate ? 2 : 0) + (isVirtual ? -3 : 2) });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address || null;
}

function makeRoomId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function makeToken() {
  return crypto.randomBytes(18).toString("hex");
}

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const rooms = new Map();

function buildControllerUrl(roomId, hostOverride, publicAppUrl) {
  const fallbackPub = process.env.NODE_ENV === "production"
    ? process.env.URL || DEFAULT_PUBLIC_APP_URL
    : "";
  const pub = (publicAppUrl || process.env.PUBLIC_APP_URL || fallbackPub).trim().replace(/\/+$/, "");
  if (pub && !/localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\./i.test(pub)) {
    return {
      url: `${pub}/controller?room=${encodeURIComponent(roomId)}`,
      lanAvailable: true
    };
  }
  const host = (hostOverride || getLanIp() || "").trim();
  if (!host || host === "localhost" || host === "127.0.0.1") {
    return { url: null, lanAvailable: false };
  }
  return {
    url: `http://${host}:${PORT}/controller?room=${encodeURIComponent(roomId)}`,
    lanAvailable: true
  };
}

app.get("/api/qr", async (req, res) => {
  const roomId = String(req.query.room || "").toUpperCase();
  const hostOverride = String(req.query.host || "").replace(/[^a-zA-Z0-9.\-:]/g, "");
  if (!rooms.has(roomId)) return res.status(404).json({ error: "Room not found" });

  const { url, lanAvailable } = buildControllerUrl(roomId, hostOverride);
  if (!url) return res.json({ url: null, qrDataUrl: null, lanAvailable: false });

  try {
    const qrDataUrl = await QRCode.toDataURL(url, { width: 360, margin: 2 });
    return res.json({ url, qrDataUrl, lanAvailable: true });
  } catch {
    return res.status(500).json({ error: "QR generation failed" });
  }
});

function sanitizeMatchForClient(match) {
  if (!match) return null;
  return {
    phase: match.phase,
    turnIndex: match.turnIndex,
    picksPerPlayer: match.picksPerPlayer,
    picksMade: match.picksMade,
    totalPicks: match.totalPicks,
    leaderId: match.leaderId,
    players: match.players.map((p) => ({
      id: p.id,
      name: p.name,
      mascot: p.mascot,
      score: p.score,
      picksUsed: p.picksUsed,
      joinOrder: p.joinOrder
    })),
    boxes: match.boxes.map((b) => ({
      id: b.id,
      number: b.number,
      state: b.state,
      openedBy: b.openedBy,
      reward: b.state === "unopened" ? null : b.reward
    }))
  };
}

function getRoomPublicState(room) {
  return {
    roomId: room.roomId,
    status: room.status,
    maxPlayers: MAX_PLAYERS,
    connectedCount: room.players.filter((p) => p.connected).length,
    totalPlayers: room.players.length,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      mascot: p.mascot,
      connected: p.connected,
      isLocal: p.isLocal
    })),
    pendingSochLo: room.pendingSochLo
      ? { boxId: room.pendingSochLo.boxId, playerId: room.pendingSochLo.playerId, line: room.pendingSochLo.line }
      : null,
    isProcessing: room.isProcessing,
    match: sanitizeMatchForClient(room.match),
    lastComment: room.lastComment
  };
}

function broadcastRoom(room) {
  io.to(room.roomId).emit("room:state", getRoomPublicState(room));
}

function pickMascot(room) {
  const used = new Set(room.players.map((p) => p.mascot));
  const free = shuffle(MASCOTS).find((m) => !used.has(m));
  return free || MASCOTS[room.players.length % MASCOTS.length];
}

function startRemainingReveal(room) {
  if (!room.match || room.match.phase !== "revealing_remaining") return;
  clearInterval(room.revealInterval);
  room.lastComment = { speaker: "donkey", text: "YEH THAY WOH BOXES JO AAP MISS KAR GAYE!" };
  broadcastRoom(room);

  room.revealInterval = setInterval(() => {
    const left = GameEngine.getRemainingBoxes(room.match);
    if (!left.length) {
      clearInterval(room.revealInterval);
      GameEngine.finishGame(room.match);
      room.status = "finished";
      room.lastComment = { speaker: "sheru", text: "OYE HOYE! KYA JEET HAI! Full paisa wasool!" };
      broadcastRoom(room);
      return;
    }
    GameEngine.revealRemainingBox(room.match, left[0].id);
    broadcastRoom(room);
  }, 550);
}

function executeBoxOpen(room, boxId) {
  if (!room.match || room.match.phase !== "playing") return;
  room.isProcessing = true;
  io.to(room.roomId).emit("game:box_opening", { boxId });
  broadcastRoom(room);

  setTimeout(() => {
    const res = GameEngine.openBox(room.match, boxId);
    if (!res) {
      room.isProcessing = false;
      broadcastRoom(room);
      return;
    }

    let comment = { speaker: "sheru", text: "Wah bhai wah! Abhi game baqi hai!" };
    if (res.overtook) {
      comment = { speaker: "sheru", text: "BAAZI PALAT GAYI! Kya chaal chali hai!" };
    } else if (res.delta >= 200) {
      comment = { speaker: "donkey", text: "Haye Allah! Itne points?! Kya qismat hai!" };
    } else if (res.delta < 0) {
      comment = { speaker: "donkey", text: "Haye Allah! Bhai, meri toh phat rahi hai!" };
    } else if (res.delta === 0) {
      comment = { speaker: "sheru", text: "Sheru Bhai ko sab pata hai! Khali dabba!" };
    }
    room.lastComment = comment;

    io.to(room.roomId).emit("game:box_opened", {
      boxId,
      playerId: res.player.id,
      delta: res.delta,
      overtook: res.overtook,
      reward: res.box.reward
    });

    setTimeout(() => {
      room.isProcessing = false;
      if (res.phase === "revealing_remaining") {
        room.status = "revealing_remaining";
        startRemainingReveal(room);
      } else {
        const nextP = room.match.players[room.match.turnIndex];
        room.lastComment = { speaker: "donkey", text: `Ab ${nextP.name} ki baari hai! Dekh ke box chunna!` };
        broadcastRoom(room);
      }
    }, 1750);
  }, 480);
}

io.on("connection", (socket) => {
  let lastActionAt = 0;
  const allowAction = () => {
    const now = Date.now();
    if (now - lastActionAt < 180) return false;
    lastActionAt = now;
    return true;
  };

  socket.on("host:create_room", async (payload, cb) => {
    const roomId = makeRoomId();
    const hostToken = makeToken();
    const room = {
      roomId,
      hostToken,
      hostSocketId: socket.id,
      status: "waiting",
      players: [],
      match: null,
      pendingSochLo: null,
      isProcessing: false,
      lastComment: null,
      revealInterval: null
    };
    rooms.set(roomId, room);
    socket.join(roomId);

    const hostOverride = payload?.hostOverride ? String(payload.hostOverride).replace(/[^a-zA-Z0-9.\-:]/g, "") : "";
    const publicAppUrl = payload?.publicAppUrl ? String(payload.publicAppUrl).trim() : "";
    const { url, lanAvailable } = buildControllerUrl(roomId, hostOverride, publicAppUrl);
    const qrDataUrl = url ? await QRCode.toDataURL(url, { width: 360, margin: 2 }) : null;

    cb?.({ ok: true, roomId, hostToken, url, qrDataUrl, lanAvailable, state: getRoomPublicState(room) });
  });

  // Puts a reconnecting TV screen back into its room so it keeps receiving updates.
  socket.on("host:rejoin", (payload, cb) => {
    const room = rooms.get(String(payload?.roomId || "").toUpperCase());
    if (!room || room.hostToken !== payload?.hostToken) return cb?.({ ok: false, error: "Room not found" });
    room.hostSocketId = socket.id;
    socket.join(room.roomId);
    cb?.({ ok: true, state: getRoomPublicState(room) });
  });

  socket.on("host:sync_local_players", (payload, cb) => {
    const room = rooms.get(String(payload?.roomId || "").toUpperCase());
    if (!room || room.hostToken !== payload?.hostToken) return cb?.({ ok: false, error: "Unauthorized" });
    if (room.status !== "waiting" && room.status !== "ready") return cb?.({ ok: false, error: "Game already started" });

    const remotePlayers = room.players.filter((p) => !p.isLocal);
    const localNames = Array.isArray(payload?.localNames) ? payload.localNames : [];
    const nextPlayers = [...remotePlayers];

    for (const raw of localNames) {
      const name = String(raw || "").trim().slice(0, 14);
      if (!name || nextPlayers.length >= MAX_PLAYERS) continue;
      if (nextPlayers.some((p) => p.name.toLowerCase() === name.toLowerCase())) continue;
      nextPlayers.push({
        id: crypto.randomBytes(4).toString("hex"),
        token: null,
        name,
        mascot: pickMascot({ players: nextPlayers }),
        connected: true,
        isLocal: true,
        socketId: null
      });
    }

    room.players = nextPlayers;
    room.status = room.players.length >= MIN_PLAYERS ? "ready" : "waiting";
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on("player:join", (payload, cb) => {
    if (!allowAction()) return cb?.({ ok: false, error: "Too fast!" });
    const roomId = String(payload?.roomId || "").trim().toUpperCase();
    const room = rooms.get(roomId);
    if (!room) return cb?.({ ok: false, error: "Room nahi mila! Check code." });
    if (room.status === "closed") return cb?.({ ok: false, error: "Room band ho chuka hai." });

    const existingToken = payload?.playerToken ? String(payload.playerToken) : "";
    if (existingToken) {
      const returning = room.players.find((p) => p.token === existingToken);
      if (returning) {
        returning.connected = true;
        returning.socketId = socket.id;
        socket.join(roomId);
        broadcastRoom(room);
        return cb?.({
          ok: true,
          reconnected: true,
          playerId: returning.id,
          playerToken: returning.token,
          player: { id: returning.id, name: returning.name, mascot: returning.mascot },
          state: getRoomPublicState(room)
        });
      }
    }

    if (room.status !== "waiting" && room.status !== "ready") {
      return cb?.({ ok: false, error: "Game pehle hi shuru ho chuka hai!" });
    }
    if (room.players.length >= MAX_PLAYERS) {
      return cb?.({ ok: false, error: "Room full hai! Max 5 players." });
    }

    const name = String(payload?.name || "").trim();
    if (!name) return cb?.({ ok: false, error: "Apna naam likho!" });
    if (name.length > 14) return cb?.({ ok: false, error: "Naam max 14 characters ka ho." });
    if (room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      return cb?.({ ok: false, error: "Yeh naam pehle se liya ja chuka hai!" });
    }

    const player = {
      id: crypto.randomBytes(4).toString("hex"),
      token: makeToken(),
      name,
      mascot: pickMascot(room),
      connected: true,
      isLocal: false,
      socketId: socket.id
    };
    room.players.push(player);
    room.status = room.players.length >= MIN_PLAYERS ? "ready" : "waiting";
    socket.join(roomId);
    broadcastRoom(room);

    cb?.({
      ok: true,
      reconnected: false,
      playerId: player.id,
      playerToken: player.token,
      player: { id: player.id, name: player.name, mascot: player.mascot },
      state: getRoomPublicState(room)
    });
  });

  socket.on("host:start_game", (payload, cb) => {
    const room = rooms.get(String(payload?.roomId || "").toUpperCase());
    if (!room || room.hostToken !== payload?.hostToken) return cb?.({ ok: false, error: "Unauthorized" });
    if (room.players.length < MIN_PLAYERS) return cb?.({ ok: false, error: "Kam az kam 2 players chahiye!" });

    clearInterval(room.revealInterval);
    room.pendingSochLo = null;
    room.isProcessing = false;
    room.match = GameEngine.createMatch(room.players);
    room.status = "playing";
    room.lastComment = { speaker: "sheru", text: "Sheru Bhai aa gaya! Chalo dekhte hain aaj kis ki qismat chamakti hai!" };
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on("player:select_box", (payload, cb) => {
    if (!allowAction()) return cb?.({ ok: false, error: "Wait a moment..." });
    const roomId = String(payload?.roomId || "").toUpperCase();
    const room = rooms.get(roomId);
    if (!room || room.status !== "playing" || !room.match) {
      return cb?.({ ok: false, error: "Game active nahi hai." });
    }
    if (room.isProcessing || room.pendingSochLo) {
      return cb?.({ ok: false, error: "Abhi pichla box khul raha hai!" });
    }

    const player = room.players.find((p) => p.token === payload?.playerToken && p.socketId === socket.id);
    if (!player) return cb?.({ ok: false, error: "Unauthorized player." });

    const currentTurnPlayer = room.match.players[room.match.turnIndex];
    if (!currentTurnPlayer || currentTurnPlayer.id !== player.id) {
      return cb?.({ ok: false, error: `Abhi ${currentTurnPlayer?.name || "kisi aur"} ki baari hai!` });
    }

    const boxId = Number(payload?.boxId);
    const box = room.match.boxes[boxId];
    if (!box || box.state !== "unopened") {
      return cb?.({ ok: false, error: "Yeh box pehle hi khul chuka hai!" });
    }

    if (GameEngine.shouldTriggerSochLo()) {
      const line = SOCH_LO_LINES[Math.floor(Math.random() * SOCH_LO_LINES.length)];
      room.pendingSochLo = { boxId, playerId: player.id, line };
      room.lastComment = { speaker: "sheru", text: "SOCH LO! Baad mein mujhe blame mat karna!" };
      io.to(room.roomId).emit("game:sochlo", room.pendingSochLo);
      broadcastRoom(room);
      return cb?.({ ok: true, sochLo: true });
    }

    room.lastComment = { speaker: "donkey", text: "OYE! Yeh box kuch zyada hi suspicious lag raha hai!" };
    executeBoxOpen(room, boxId);
    cb?.({ ok: true, sochLo: false });
  });

  socket.on("player:confirm_sochlo", (payload, cb) => {
    const room = rooms.get(String(payload?.roomId || "").toUpperCase());
    if (!room || !room.pendingSochLo) return cb?.({ ok: false, error: "No pending confirmation." });
    const player = room.players.find((p) => p.token === payload?.playerToken && p.socketId === socket.id);
    if (!player || player.id !== room.pendingSochLo.playerId) {
      return cb?.({ ok: false, error: "Unauthorized confirmation." });
    }
    const { boxId } = room.pendingSochLo;
    room.pendingSochLo = null;
    executeBoxOpen(room, boxId);
    cb?.({ ok: true });
  });

  socket.on("host:select_local_box", (payload, cb) => {
    const room = rooms.get(String(payload?.roomId || "").toUpperCase());
    if (!room || room.hostToken !== payload?.hostToken || room.status !== "playing" || !room.match) {
      return cb?.({ ok: false, error: "Unauthorized" });
    }
    if (room.isProcessing || room.pendingSochLo) return cb?.({ ok: false, error: "Busy" });
    const active = room.players.find((p) => p.id === room.match.players[room.match.turnIndex].id);
    if (!active || !active.isLocal) return cb?.({ ok: false, error: "Remote player's turn!" });

    const boxId = Number(payload?.boxId);
    const box = room.match.boxes[boxId];
    if (!box || box.state !== "unopened") return cb?.({ ok: false, error: "Invalid box" });

    if (GameEngine.shouldTriggerSochLo()) {
      const line = SOCH_LO_LINES[Math.floor(Math.random() * SOCH_LO_LINES.length)];
      room.pendingSochLo = { boxId, playerId: active.id, line };
      room.lastComment = { speaker: "sheru", text: "SOCH LO! Baad mein mujhe blame mat karna!" };
      io.to(room.roomId).emit("game:sochlo", room.pendingSochLo);
      broadcastRoom(room);
      return cb?.({ ok: true, sochLo: true });
    }
    executeBoxOpen(room, boxId);
    cb?.({ ok: true, sochLo: false });
  });

  socket.on("host:confirm_sochlo", (payload, cb) => {
    const room = rooms.get(String(payload?.roomId || "").toUpperCase());
    if (!room || room.hostToken !== payload?.hostToken || !room.pendingSochLo) {
      return cb?.({ ok: false, error: "Unauthorized" });
    }
    const { boxId } = room.pendingSochLo;
    room.pendingSochLo = null;
    executeBoxOpen(room, boxId);
    cb?.({ ok: true });
  });

  socket.on("host:skip_reveal", (payload, cb) => {
    const room = rooms.get(String(payload?.roomId || "").toUpperCase());
    if (!room || room.hostToken !== payload?.hostToken || !room.match) return cb?.({ ok: false });
    clearInterval(room.revealInterval);
    GameEngine.getRemainingBoxes(room.match).forEach((b) => GameEngine.revealRemainingBox(room.match, b.id));
    GameEngine.finishGame(room.match);
    room.status = "finished";
    room.lastComment = { speaker: "sheru", text: "OYE HOYE! KYA JEET HAI! Full paisa wasool!" };
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on("host:play_again", (payload, cb) => {
    const room = rooms.get(String(payload?.roomId || "").toUpperCase());
    if (!room || room.hostToken !== payload?.hostToken) return cb?.({ ok: false });
    clearInterval(room.revealInterval);
    room.pendingSochLo = null;
    room.isProcessing = false;
    const freshMascots = shuffle(MASCOTS);
    room.players.forEach((p, i) => {
      p.mascot = freshMascots[i];
    });
    room.match = GameEngine.createMatch(room.players);
    room.status = "playing";
    room.lastComment = { speaker: "sheru", text: "Naya round! Ab dekhte hain kaun jeetta hai!" };
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on("disconnect", () => {
    for (const room of rooms.values()) {
      const p = room.players.find((pl) => pl.socketId === socket.id);
      if (p) {
        p.connected = false;
        p.socketId = null;
        broadcastRoom(room);
      }
    }
  });
});

module.exports = { app, server, getLanIp, PORT };
