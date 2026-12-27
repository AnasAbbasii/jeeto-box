(() => {
  /* ---- Phase 1: Start Screen Elements ---- */
  const startScreen = document.getElementById("screen-start");
  const slotsEl = document.getElementById("player-slots");
  const startBtn = document.getElementById("btn-start");
  const backdrop = document.getElementById("modal-backdrop");
  const form = document.getElementById("player-form");
  const input = document.getElementById("player-input");
  const errorEl = document.getElementById("modal-error");
  const cancelBtn = document.getElementById("modal-cancel");
  const particlesEl = document.getElementById("particles");
  const mascots = [document.getElementById("mascot-donkey"), document.getElementById("mascot-sheru")];
  const donkeyBubble = document.getElementById("bubble-donkey");
  const sheruBubble = document.getElementById("bubble-sheru");

  /* ---- QR Panel Elements ---- */
  const qrImg = document.getElementById("qr-img");
  const qrFallback = document.getElementById("qr-fallback");
  const roomConnCount = document.getElementById("room-conn-count");

  /* ---- Phase 2: Gameplay Elements ---- */
  const gameScreen = document.getElementById("screen-game");
  const gameStage = document.getElementById("game-stage");
  const leaderboardEl = document.getElementById("leaderboard");
  const hostDonkeyEl = document.getElementById("host-donkey");
  const hostSheruEl = document.getElementById("host-sheru");
  const turnBannerEl = document.getElementById("turn-banner");
  const turnMascotEl = document.getElementById("turn-mascot");
  const turnTextEl = document.getElementById("turn-text");
  const donkeySpeechEl = document.getElementById("donkey-speech");
  const donkeySpeechTextEl = document.getElementById("donkey-speech-text");
  const sheruSpeechEl = document.getElementById("sheru-speech");
  const sheruSpeechTextEl = document.getElementById("sheru-speech-text");
  const skipRevealBtn = document.getElementById("btn-skip-reveal");
  const boxGridEl = document.getElementById("box-grid");

  /* ---- Cinematic Reveal Elements ---- */
  const revealStageEl = document.getElementById("reveal-stage");
  const revealBadgeEl = document.getElementById("reveal-badge");
  const revealIconEl = document.getElementById("reveal-icon");
  const revealNameEl = document.getElementById("reveal-name");
  const revealPtsEl = document.getElementById("reveal-pts");
  const revealReactionEl = document.getElementById("reveal-reaction");

  /* ---- Celebration Scene Elements ---- */
  const celebrationScene = document.getElementById("celebration-scene");
  const confettiLayer = document.getElementById("confetti-layer");
  const victoryTitle = document.getElementById("victory-title");
  const victorySub = document.getElementById("victory-sub");
  const lineupEl = document.getElementById("celebration-lineup");
  const celebSpeakerEl = document.getElementById("celeb-speaker");
  const celebTextEl = document.getElementById("celeb-text");
  const celebScoresEl = document.getElementById("celebration-scores");
  const playAgainBtn = document.getElementById("btn-play-again");
  const backSetupBtn = document.getElementById("btn-back-setup");

  /* ---- SOCH LO Modal Elements ---- */
  const sochLoBackdrop = document.getElementById("sochlo-backdrop");
  const sochLoLine = document.getElementById("sochlo-line");
  const sochLoConfirmBtn = document.getElementById("btn-sochlo-confirm");

  const DONKEY_LINES = ["Kya Scene Hai?", "Oye Hoye!", "Haye Allah!"];
  const SHERU_LINES = ["Sheru Bhai Aa Gaya!", "Scene On Hai!", "Full Paisa Wasool!"];
  const BOX_TEXTURES = ["tex-wood", "tex-card", "tex-stripe", "tex-fabric", "tex-crate"];
  const VICTORY_EMOTES = ["emote-jump", "emote-dance", "emote-spin", "emote-bounce", "emote-wave", "emote-pose"];

  const setupState = GameSetup.createSetupState();
  let activeSlot = -1;
  let lineIdx = 0;

  const cfg = window.JEETO_CONFIG || {};
  const isLocalOrigin = /^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(window.location.hostname);
  // WebSocket first; fall back to HTTP polling on networks that block it.
  const socketOptions = { transports: ["websocket", "polling"], tryAllTransports: true, reconnectionAttempts: 3 };
  let socket = typeof io === "function"
    ? (cfg.backendUrl ? io(cfg.backendUrl, socketOptions) : io(socketOptions))
    : null;
  let roomId = null;
  let hostToken = null;
  let roomState = null;
  let match = null;
  let lastDelta = null;
  let turnMood = "state-idle";
  let lastCommentKey = "";
  let localBusy = false;
  let localPendingBoxId = null;
  let localRevealTimer = null;

  function mountHostClones() {
    if (!hostDonkeyEl.querySelector(".mascot-svg") && mascots[0]) {
      const d = mascots[0].cloneNode(true);
      d.removeAttribute("id");
      hostDonkeyEl.appendChild(d);
    }
    if (!hostSheruEl.querySelector(".mascot-svg") && mascots[1]) {
      const s = mascots[1].cloneNode(true);
      s.removeAttribute("id");
      hostSheruEl.appendChild(s);
    }
  }

  function spawnParticles() {
    const colors = ["#ff4d6d", "#38bdf8", "#34d399", "#fb923c", "#ffffff"];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 18; i++) {
      const dot = document.createElement("span");
      const size = 10 + Math.floor(Math.random() * 14);
      dot.className = "particle";
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.left = `${Math.random() * 100}%`;
      dot.style.background = colors[i % colors.length];
      dot.style.opacity = (0.24 + Math.random() * 0.36).toFixed(2);
      dot.style.animationDuration = `${8 + Math.random() * 9}s`;
      dot.style.animationDelay = `${-Math.random() * 12}s`;
      frag.appendChild(dot);
    }
    particlesEl.appendChild(frag);
  }

  function setBubble(el, text) {
    if (!el) return;
    el.textContent = text;
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
  }

  function cheerStartMascots() {
    mascots.forEach((m) => {
      if (!m) return;
      m.classList.remove("react");
      void m.offsetWidth;
      m.classList.add("react");
    });
    setBubble(donkeyBubble, "Wah Bhai Wah!");
    setBubble(sheruBubble, "Scene On Hai!");
  }

  function celebrateElement(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ["#ff4d6d", "#38bdf8", "#34d399", "#ffd13b", "#ea580c"];

    for (let i = 0; i < 8; i++) {
      const dot = document.createElement("span");
      const angle = (Math.PI * 2 * i) / 8;
      const dist = 34 + Math.random() * 24;
      dot.className = "burst-dot";
      dot.style.left = `${cx}px`;
      dot.style.top = `${cy}px`;
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      dot.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
      document.body.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
    }
  }

  /* ---- QR & Room Management ---- */
  function updateQrDisplay(qrDataUrl, lanAvailable) {
    if (lanAvailable && qrDataUrl) {
      qrImg.src = qrDataUrl;
      qrImg.hidden = false;
      qrFallback.hidden = true;
    } else {
      qrImg.hidden = true;
      qrFallback.hidden = false;
      qrFallback.textContent = "Same Wi-Fi par connect karein";
    }
  }

  if (socket) {
    const createRoom = () => {
      const publicAppUrl = isLocalOrigin ? "" : (cfg.publicAppUrl || window.location.origin);
      socket.emit("host:create_room", { publicAppUrl }, (res) => {
        if (!res?.ok) return;
        roomId = res.roomId;
        hostToken = res.hostToken;
        updateQrDisplay(res.qrDataUrl, res.lanAvailable);
        applyRoomState(res.state);
      });
    };

    socket.on("connect", () => {
      if (!roomId) return createRoom();
      socket.emit("host:rejoin", { roomId, hostToken }, (res) => {
        if (res?.ok) return applyRoomState(res.state);
        // The backend restarted and the room is gone: return to setup with a fresh QR code.
        roomId = null;
        hostToken = null;
        match = null;
        sochLoBackdrop.hidden = true;
        revealStageEl.hidden = true;
        confettiLayer.innerHTML = "";
        gameScreen.hidden = true;
        startScreen.hidden = false;
        createRoom();
      });
    });

    // Let the backend go idle when this screen has been in the background for a while.
    let hiddenTimer = null;
    document.addEventListener("visibilitychange", () => {
      clearTimeout(hiddenTimer);
      if (document.hidden) {
        hiddenTimer = setTimeout(() => socket.disconnect(), 5 * 60 * 1000);
      } else if (!socket.active) {
        socket.connect();
      }
    });

    socket.on("connect_error", () => {
      if (!roomId) {
        qrImg.hidden = true;
        qrFallback.hidden = false;
        qrFallback.textContent = "Local Play Ready! (+ se players add karein)";
      }
    });

    socket.on("room:state", (state) => {
      applyRoomState(state);
    });

    socket.on("game:box_opening", ({ boxId }) => {
      boxGridEl.classList.add("is-dimmed");
      const btn = boxGridEl.querySelector(`[data-box="${boxId}"]`);
      if (btn) btn.classList.add("is-selected", "opening");
      const line = HostReactions.getLine("onSelect");
      setHostComment(line.host, line.text);
      VfxSystem?.emit("BOX_SELECTED", btn);
      GameAudio.play("open");
    });

    socket.on("game:box_opened", ({ boxId, playerId, delta, overtook, reward }) => {
      boxGridEl.classList.remove("is-dimmed");
      const reaction = HostReactions.getOutcomeReaction(reward, overtook);
      setHostComment(reaction.host, reaction.text);
      const boxEl = boxGridEl.querySelectorAll(".mbox")[boxId];

      lastDelta = { playerId, value: delta };
      if (overtook) {
        GameAudio.play("overtake");
        turnMood = "state-happy";
        VfxSystem?.emit("PLAYER_OVERTAKES", leaderboardEl);
      } else if (delta >= 200) {
        GameAudio.play("jackpot");
        turnMood = "state-happy";
        VfxSystem?.emit("BIG_REWARD", revealStageEl);
      } else if (delta > 0) {
        GameAudio.play("prize");
        turnMood = "state-playful";
        VfxSystem?.emit("SMALL_REWARD", boxEl);
      } else if (delta < 0) {
        GameAudio.play("negative");
        turnMood = "state-sad";
        VfxSystem?.emit("PENALTY", revealStageEl);
      } else {
        GameAudio.play("empty");
        turnMood = "state-shock";
        VfxSystem?.emit("EMPTY_BOX", boxEl);
      }

      // Stage 3: Object Zoom Cinematic Reveal
      revealBadgeEl.textContent = delta >= 200 ? "JACKPOT!" : delta > 0 ? "BIG PRIZE!" : delta < 0 ? "OYE HOYE!" : "KHALI DABBA!";
      revealIconEl.textContent = reward.icon;
      revealNameEl.textContent = reward.title.toUpperCase();
      const ptsStr = delta > 0 ? `+${delta} POINTS` : delta < 0 ? `${delta} POINTS` : "0 POINTS";
      revealPtsEl.textContent = ptsStr;
      revealPtsEl.className = `reveal-pts ${delta < 0 ? "is-neg" : delta === 0 ? "is-zero" : ""}`;
      revealReactionEl.textContent = `${reaction.host === "donkey" ? "Donkey" : "Sheru Bhai"}: "${reaction.text}"`;
      revealStageEl.hidden = false;

      celebrateElement(boxEl);
      setTimeout(() => {
        revealStageEl.hidden = true;
        lastDelta = null;
        turnMood = "state-idle";
        if (match) renderGameplay();
      }, 1650);
    });

    socket.on("game:sochlo", (pending) => {
      GameAudio.play("sochlo");
      sochLoLine.textContent = pending.line;
      sochLoBackdrop.hidden = false;
    });
  }

  function applyRoomState(state) {
    if (!state) return;
    roomState = state;
    roomConnCount.textContent = `${state.totalPlayers} / ${state.maxPlayers} Players`;

    if (state.status === "waiting" || state.status === "ready") {
      renderSetupFromRoom(state);
      return;
    }

    if (state.match) {
      match = state.match;
      sochLoBackdrop.hidden = !state.pendingSochLo;
      if (state.pendingSochLo) sochLoLine.textContent = state.pendingSochLo.line;

      if (state.status === "finished") {
        showCelebration();
        return;
      }

      mountHostClones();
      confettiLayer.innerHTML = "";
      startScreen.hidden = true;
      gameScreen.hidden = false;
      gameStage.hidden = false;
      leaderboardEl.hidden = false;
      celebrationScene.hidden = true;

      if (state.lastComment) {
        const key = `${state.lastComment.speaker}:${state.lastComment.text}`;
        if (key !== lastCommentKey) {
          lastCommentKey = key;
          setHostComment(state.lastComment.speaker, state.lastComment.text, {
            showSkip: state.status === "revealing_remaining"
          });
        }
      }
      renderGameplay();
    }
  }

  /* ---- Phase 1 Setup (Local + Remote Sync) ---- */
  function renderSetupFromRoom(state) {
    const players = state.players || [];
    slotsEl.innerHTML = Array.from({ length: 5 }, (_, i) => {
      const p = players[i];
      if (!p) {
        return `<button class="slot empty" type="button" data-slot="${i}" aria-label="Add player ${i + 1}">+</button>`;
      }
      const mascotHtml = p.mascot && typeof PlayerMascots !== "undefined"
        ? `<span class="slot-mascot" aria-hidden="true">${PlayerMascots.getMascotSvg(p.mascot, "state-idle")}</span>`
        : "";
      const removeHtml = p.isLocal ? `<span class="slot-remove" aria-hidden="true">×</span>` : "";
      return `<button class="slot filled" type="button" data-slot="${i}" data-local="${p.isLocal ? "1" : "0"}" aria-label="${p.name}">${mascotHtml}<span class="slot-name"></span>${removeHtml}</button>`;
    }).join("");

    players.forEach((p, i) => {
      const el = slotsEl.querySelector(`[data-slot="${i}"] .slot-name`);
      if (el) el.textContent = p.name;
    });

    startBtn.disabled = players.length < 2;
  }

  function renderSetupLocal() {
    slotsEl.innerHTML = setupState.slots
      .map((name, i) => {
        if (!name) return `<button class="slot empty" type="button" data-slot="${i}" aria-label="Add player ${i + 1}">+</button>`;
        return `<button class="slot filled" type="button" data-slot="${i}" data-local="1"><span class="slot-name"></span><span class="slot-remove" aria-hidden="true">×</span></button>`;
      })
      .join("");
    setupState.slots.forEach((name, i) => {
      if (name) slotsEl.querySelector(`[data-slot="${i}"] .slot-name`).textContent = name;
    });
    startBtn.disabled = !GameSetup.canStart(setupState);
  }

  function syncLocalToServer() {
    if (!socket || !roomId) return renderSetupLocal();
    socket.emit("host:sync_local_players", {
      roomId,
      hostToken,
      localNames: GameSetup.getPlayers(setupState)
    });
  }

  function openNameModal(slotIndex) {
    activeSlot = slotIndex;
    input.value = "";
    errorEl.textContent = "";
    backdrop.hidden = false;
    input.focus();
  }

  function closeNameModal() {
    backdrop.hidden = true;
    activeSlot = -1;
  }

  document.addEventListener("pointerdown", () => GameAudio.unlock(), { once: true });

  slotsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-slot]");
    if (!btn) return;
    const idx = Number(btn.dataset.slot);
    if (btn.classList.contains("filled")) {
      if (btn.dataset.local === "1") {
        const name = btn.querySelector(".slot-name")?.textContent;
        const localIdx = setupState.slots.findIndex((s) => s === name);
        if (localIdx >= 0) GameSetup.removePlayer(setupState, localIdx);
        GameAudio.play("empty");
        syncLocalToServer();
      }
    } else {
      GameAudio.play("select");
      openNameModal(idx);
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const res = GameSetup.addPlayer(setupState, setupState.slots.findIndex((s) => !s), input.value);
    if (!res.ok) {
      errorEl.textContent = res.error;
      GameAudio.play("empty");
      input.focus();
      return;
    }
    GameAudio.play("prize");
    closeNameModal();
    syncLocalToServer();
    cheerStartMascots();
  });

  cancelBtn.addEventListener("click", closeNameModal);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeNameModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !backdrop.hidden) closeNameModal();
  });

  /* ---- Phase 2 Gameplay Rendering ---- */
  function setHostComment(who, text, { showSkip = false } = {}) {
    const isDonkey = who === "donkey";
    if (donkeySpeechEl && sheruSpeechEl) {
      donkeySpeechEl.hidden = !isDonkey;
      sheruSpeechEl.hidden = isDonkey;
      const targetBubble = isDonkey ? donkeySpeechEl : sheruSpeechEl;
      const targetText = isDonkey ? donkeySpeechTextEl : sheruSpeechTextEl;
      if (targetText) targetText.textContent = text;
      targetBubble.classList.remove("pop");
      void targetBubble.offsetWidth;
      targetBubble.classList.add("pop");
    }
    if (skipRevealBtn) skipRevealBtn.hidden = !showSkip;

    hostDonkeyEl.classList.toggle("is-speaking", isDonkey);
    hostSheruEl.classList.toggle("is-speaking", !isDonkey);
  }

  function renderLeaderboard() {
    const ranked = GameEngine.getRankedPlayers(match);
    const activePlayer = match.players[match.turnIndex];

    leaderboardEl.innerHTML = ranked
      .map((p) => {
        const isTurn = match.phase === "playing" && activePlayer && p.id === activePlayer.id;
        const cls = ["lb-card", p.isLeader ? "is-leader" : "", isTurn ? "is-turn" : ""].filter(Boolean).join(" ");
        const crown = p.isLeader ? `<span class="lb-crown" aria-hidden="true">👑</span>` : "";
        const lobbyP = roomState?.players?.find((rp) => rp.id === p.id);
        const connHtml = lobbyP && !lobbyP.isLocal ? `<span class="lb-conn ${lobbyP.connected ? "" : "is-off"}"></span>` : "";
        const mood = lastDelta && lastDelta.playerId === p.id
          ? (lastDelta.value > 0 ? "state-happy" : lastDelta.value < 0 ? "state-sad" : "state-shock")
          : "state-idle";
        let deltaHtml = "";
        if (lastDelta && lastDelta.playerId === p.id && lastDelta.value !== 0) {
          const sign = lastDelta.value > 0 ? `+${lastDelta.value}` : `${lastDelta.value}`;
          deltaHtml = `<span class="lb-delta ${lastDelta.value < 0 ? "neg" : ""}">${sign}</span>`;
        }
        return `<div class="${cls}"><span class="lb-rank">${p.rank}</span><div class="lb-mascot">${PlayerMascots.getMascotSvg(p.mascot, mood)}</div><div class="lb-info"><span class="lb-name"></span><span class="lb-score">${p.score} pts</span></div>${connHtml}${crown}${deltaHtml}</div>`;
      })
      .join("");

    leaderboardEl.querySelectorAll(".lb-card").forEach((card, i) => {
      card.querySelector(".lb-name").textContent = ranked[i].name;
    });
  }

  function renderTurnBanner() {
    if (match.phase === "playing") {
      const p = match.players[match.turnIndex];
      turnMascotEl.innerHTML = PlayerMascots.getMascotSvg(p.mascot, turnMood);
      turnTextEl.textContent = `AB ${p.name.toUpperCase()} KI BAARI HAI!`;
    } else if (match.phase === "revealing_remaining") {
      turnMascotEl.innerHTML = "";
      turnTextEl.textContent = "YEH THAY WOH BOXES JO AAP MISS KAR GAYE!";
    }
  }

  function renderBoxes() {
    const active = match.players[match.turnIndex];
    const activeLobby = roomState?.players?.find((rp) => rp.id === active?.id);
    const localCanClick = !roomState || (activeLobby && activeLobby.isLocal);
    const locked = match.phase !== "playing" || roomState?.isProcessing || Boolean(roomState?.pendingSochLo) || !localCanClick;

    boxGridEl.classList.toggle("is-locked", locked);
    boxGridEl.innerHTML = match.boxes
      .map((box, idx) => {
        const tex = BOX_TEXTURES[idx % BOX_TEXTURES.length];
        if (box.state === "unopened") {
          return `<button class="mbox ${tex}" type="button" data-box="${box.id}" aria-label="Mystery box ${box.number}"><span class="mbox-num">${box.number}</span></button>`;
        }
        const r = box.reward;
        const ptsText = r.value > 0 ? `+${r.value}` : `${r.value}`;
        const ptsCls = r.value < 0 ? "neg" : "pos";
        const stateCls = box.state === "missed" ? "missed" : `opened kind-${r.kind}`;
        return `<button class="mbox ${stateCls}" type="button" disabled><span class="mbox-icon">${r.icon}</span><span class="mbox-title">${r.title}</span><span class="mbox-pts ${ptsCls}">${ptsText}</span></button>`;
      })
      .join("");
  }

  function renderGameplay() {
    renderLeaderboard();
    renderTurnBanner();
    renderBoxes();
  }

  function spawnConfetti() {
    confettiLayer.innerHTML = "";
    const colors = ["#ff4d6d", "#38bdf8", "#34d399", "#ffd13b", "#ea580c"];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 36; i++) {
      const c = document.createElement("span");
      c.className = "confetti-piece";
      c.style.left = `${Math.random() * 100}%`;
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = `${3.5 + Math.random() * 3.5}s`;
      c.style.animationDelay = `${-Math.random() * 4}s`;
      frag.appendChild(c);
    }
    confettiLayer.appendChild(frag);
  }

  function showCelebration() {
    const ranked = GameEngine.getRankedPlayers(match);
    const winner = ranked[0];
    const winners = ranked.filter((p) => p.score === winner.score);

    gameStage.hidden = true;
    leaderboardEl.hidden = true;
    celebrationScene.hidden = false;

    const winnerNames = winners.map((w) => w.name).join(" & ");
    victoryTitle.textContent = `AUR AAJ KE CHAMPION HAIN... ${winnerNames.toUpperCase()}!!!`;
    victorySub.textContent = `Final Score: ${winner.score} pts — Full Paisa Wasool!`;

    const supportPlayers = ranked.slice(1).map((p) => ({ mascot: p.mascot, label: p.name }));
    const half = Math.ceil(supportPlayers.length / 2);
    const orderedLineup = [
      ...supportPlayers.slice(0, half).map((s) => ({ ...s, isWinner: false })),
      { mascot: winner.mascot, label: winnerNames, isWinner: true },
      ...supportPlayers.slice(half).map((s) => ({ ...s, isWinner: false }))
    ];

    const winnerEmote = VICTORY_EMOTES[Math.floor(Math.random() * VICTORY_EMOTES.length)];
    lineupEl.innerHTML = orderedLineup
      .map((item, idx) => {
        const cls = item.isWinner ? "lineup-slot is-winner" : "lineup-slot is-support";
        const crown = item.isWinner ? `<div class="lineup-crown" aria-hidden="true">👑</div>` : "";
        const emote = item.isWinner
          ? winnerEmote
          : VICTORY_EMOTES[(idx + Math.floor(Math.random() * 3) + 1) % VICTORY_EMOTES.length];
        return `<div class="${cls}">${crown}${PlayerMascots.getMascotSvg(item.mascot, emote)}<span class="lineup-label"></span></div>`;
      })
      .join("");

    lineupEl.querySelectorAll(".lineup-slot").forEach((slot, i) => {
      slot.querySelector(".lineup-label").textContent = orderedLineup[i].label;
    });

    celebScoresEl.innerHTML = ranked.map(() => `<span class="cscore-pill"></span>`).join("");
    celebScoresEl.querySelectorAll(".cscore-pill").forEach((pill, i) => {
      pill.textContent = `#${ranked[i].rank} ${ranked[i].name}: ${ranked[i].score} pts`;
    });

    celebSpeakerEl.textContent = "Sheru Bhai:";
    celebTextEl.textContent = "OYE HOYE! KYA JEET HAI! Full paisa wasool!";
    spawnConfetti();
    VfxSystem?.emit("WINNER_ANNOUNCED", lineupEl);
    VfxSystem?.emit("CELEBRATION_STARTED", celebrationScene);
    GameAudio.play("jackpot");
  }

  function runLocalRevealOutcome(boxId) {
    localBusy = true;
    boxGridEl.classList.add("is-dimmed");
    const btn = boxGridEl.querySelector(`[data-box="${boxId}"]`);
    if (btn) btn.classList.add("is-selected", "opening");
    const selectLine = HostReactions.getLine("onSelect");
    setHostComment(selectLine.host, selectLine.text);
    VfxSystem?.emit("BOX_SELECTED", btn);
    GameAudio.play("open");

    setTimeout(() => {
      const res = GameEngine.openBox(match, boxId);
      boxGridEl.classList.remove("is-dimmed");
      if (!res) {
        localBusy = false;
        renderGameplay();
        return;
      }

      const reaction = HostReactions.getOutcomeReaction(res.box.reward, res.overtook);
      setHostComment(reaction.host, reaction.text);
      const boxEl = boxGridEl.querySelectorAll(".mbox")[boxId];
      lastDelta = { playerId: res.player.id, value: res.delta };

      if (res.overtook) {
        GameAudio.play("overtake");
        turnMood = "state-happy";
        VfxSystem?.emit("PLAYER_OVERTAKES", leaderboardEl);
      } else if (res.delta >= 200) {
        GameAudio.play("jackpot");
        turnMood = "state-happy";
        VfxSystem?.emit("BIG_REWARD", revealStageEl);
      } else if (res.delta > 0) {
        GameAudio.play("prize");
        turnMood = "state-playful";
        VfxSystem?.emit("SMALL_REWARD", boxEl);
      } else if (res.delta < 0) {
        GameAudio.play("negative");
        turnMood = "state-sad";
        VfxSystem?.emit("PENALTY", revealStageEl);
      } else {
        GameAudio.play("empty");
        turnMood = "state-shock";
        VfxSystem?.emit("EMPTY_BOX", boxEl);
      }

      revealBadgeEl.textContent = res.delta >= 200 ? "JACKPOT!" : res.delta > 0 ? "BIG PRIZE!" : res.delta < 0 ? "OYE HOYE!" : "KHALI DABBA!";
      revealIconEl.textContent = res.box.reward.icon;
      revealNameEl.textContent = res.box.reward.title.toUpperCase();
      revealPtsEl.textContent = res.delta > 0 ? `+${res.delta} POINTS` : res.delta < 0 ? `${res.delta} POINTS` : "0 POINTS";
      revealPtsEl.className = `reveal-pts ${res.delta < 0 ? "is-neg" : res.delta === 0 ? "is-zero" : ""}`;
      revealReactionEl.textContent = `${reaction.host === "donkey" ? "Donkey" : "Sheru Bhai"}: "${reaction.text}"`;
      revealStageEl.hidden = false;
      renderGameplay();
      celebrateElement(boxEl);

      setTimeout(() => {
        revealStageEl.hidden = true;
        lastDelta = null;
        turnMood = "state-idle";
        if (res.phase === "revealing_remaining") {
          setHostComment("donkey", "YEH THAY WOH BOXES JO AAP MISS KAR GAYE!", { showSkip: true });
          renderGameplay();
          const step = () => {
            const left = GameEngine.getRemainingBoxes(match);
            if (!left.length) {
              localBusy = false;
              GameEngine.finishGame(match);
              showCelebration();
              return;
            }
            GameEngine.revealRemainingBox(match, left[0].id);
            GameAudio.play("open");
            renderBoxes();
            localRevealTimer = setTimeout(step, 520);
          };
          localRevealTimer = setTimeout(step, 620);
        } else {
          localBusy = false;
          const nextP = match.players[match.turnIndex];
          setHostComment("donkey", `Ab ${nextP.name} ki baari hai! Dekh ke box chunna!`);
          renderGameplay();
        }
      }, 1650);
    }, 480);
  }

  function startLocalMatch(playerNames) {
    clearTimeout(localRevealTimer);
    localBusy = false;
    localPendingBoxId = null;
    lastDelta = null;
    turnMood = "state-idle";
    confettiLayer.innerHTML = "";
    match = GameEngine.createMatch(playerNames);
    roomState = {
      status: "playing",
      players: match.players.map((p) => ({ id: p.id, name: p.name, mascot: p.mascot, connected: true, isLocal: true }))
    };
    mountHostClones();
    startScreen.hidden = true;
    gameScreen.hidden = false;
    gameStage.hidden = false;
    leaderboardEl.hidden = false;
    celebrationScene.hidden = true;
    sochLoBackdrop.hidden = true;
    setHostComment("sheru", "Sheru Bhai aa gaya! Chalo dekhte hain aaj kis ki qismat chamakti hai!");
    renderGameplay();
  }

  startBtn.addEventListener("click", () => {
    GameAudio.play("jackpot");
    if (socket && roomId) {
      socket.emit("host:start_game", { roomId, hostToken });
      return;
    }
    const players = GameSetup.getPlayers(setupState);
    if (players.length >= GameSetup.MIN_PLAYERS) {
      startLocalMatch(players);
    }
  });

  boxGridEl.addEventListener("click", (e) => {
    if (!match || match.phase !== "playing") return;
    const btn = e.target.closest("[data-box]");
    if (!btn) return;
    const boxId = Number(btn.dataset.box);
    if (socket && roomId) {
      socket.emit("host:select_local_box", { roomId, hostToken, boxId });
      return;
    }
    if (localBusy || localPendingBoxId !== null) return;
    const box = match.boxes[boxId];
    if (!box || box.state !== "unopened") return;

    if (GameEngine.shouldTriggerSochLo()) {
      localBusy = true;
      localPendingBoxId = boxId;
      sochLoLine.textContent = "OYE! SOCH LO... ANDAR KUCH BHI HO SAKTA HAI!";
      sochLoBackdrop.hidden = false;
      setHostComment("sheru", "SOCH LO! Baad mein mujhe blame mat karna!");
      GameAudio.play("sochlo");
      return;
    }
    runLocalRevealOutcome(boxId);
  });

  sochLoConfirmBtn.addEventListener("click", () => {
    if (socket && roomId) {
      socket.emit("host:confirm_sochlo", { roomId, hostToken });
      return;
    }
    if (localPendingBoxId === null) return;
    const boxId = localPendingBoxId;
    localPendingBoxId = null;
    sochLoBackdrop.hidden = true;
    runLocalRevealOutcome(boxId);
  });

  skipRevealBtn.addEventListener("click", () => {
    if (socket && roomId) {
      socket.emit("host:skip_reveal", { roomId, hostToken });
      return;
    }
    if (!match || match.phase !== "revealing_remaining") return;
    clearTimeout(localRevealTimer);
    GameEngine.getRemainingBoxes(match).forEach((b) => GameEngine.revealRemainingBox(match, b.id));
    localBusy = false;
    GameEngine.finishGame(match);
    showCelebration();
  });

  playAgainBtn.addEventListener("click", () => {
    GameAudio.play("select");
    if (socket && roomId) {
      socket.emit("host:play_again", { roomId, hostToken });
      return;
    }
    if (match) {
      startLocalMatch(match.players.map((p) => p.name));
    }
  });

  backSetupBtn.addEventListener("click", () => {
    confettiLayer.innerHTML = "";
    gameScreen.hidden = true;
    startScreen.hidden = false;
    GameAudio.play("select");
  });

  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(() => {
      lineIdx = (lineIdx + 1) % DONKEY_LINES.length;
      setBubble(donkeyBubble, DONKEY_LINES[lineIdx]);
      setBubble(sheruBubble, SHERU_LINES[lineIdx]);
    }, 4500);
  }

  spawnParticles();
  renderSetupLocal();

  if (!socket) {
    qrImg.hidden = true;
    qrFallback.hidden = false;
    qrFallback.textContent = "Local Play Ready! (+ se players add karein)";
  }

  if (isLocalOrigin && new URLSearchParams(window.location.search).get("preview") === "game" && typeof GameEngine !== "undefined") {
    match = GameEngine.createMatch(["Ali", "Sara", "Zain"]);
    roomState = {
      status: "playing",
      players: match.players.map((p) => ({ id: p.id, name: p.name, mascot: p.mascot, connected: true, isLocal: true }))
    };
    mountHostClones();
    startScreen.hidden = true;
    gameScreen.hidden = false;
    setHostComment("donkey", "OYE! Aaj kis ki qismat chamkay gi?");
    renderGameplay();
  }
})();
