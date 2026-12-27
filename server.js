const express = require("express");
const path = require("path");
const { app, server, getLanIp, PORT } = require("./server/game-server.js");

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use(express.static(path.join(__dirname)));
app.get("/controller", (_req, res) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.sendFile(path.join(__dirname, "controller.html"));
});

app.use((_req, res) => {
  res.status(404).sendFile(path.join(__dirname, "404.html"));
});

server.listen(PORT, "0.0.0.0", () => {
  const lan = getLanIp();
  console.log(`Jeeto Box server running on http://localhost:${PORT}`);
  if (lan) console.log(`LAN Controller URL: http://${lan}:${PORT}/controller`);
});
