(() => {
  const params = new URLSearchParams(window.location.search);
  const initialRoom = (params.get("room") || "").toUpperCase();

  const roomPill = document.getElementById("c-room-pill");
  const connPill = document.getElementById("c-conn-pill");
  const viewJoin = document.getElementById("view-join");
  const viewLobby = document.getElementById("view-lobby");
  const viewPlay = document.getElementById("view-play");
  const viewOver = document.getElementById("view-over");

  const joinForm = document.getElementById("join-form");
  const joinRoomInput = document.getElementById("join-room");
  const joinNameInput = document.getElementById("join-name");
  const joinError = document.getElementById("join-error");

  const lobbyMascot = document.getElementById("lobby-mascot");
  const lobbyWelcome = document.getElementById("lobby-welcome");
  const lobbyStatus = document.getElementById("lobby-status");

  const playMascot = document.getElementById("play-mascot");
  const playName = document.getElementById("play-name");
  const playScore = document.getElementById("play-score");
  const playRank = document.getElementById("play-rank");
  const turnPanel = document.getElementById("turn-panel");
  const turnHeadline = document.getElementById("turn-headline");
  const turnSub = document.getElementById("turn-sub");
  const commentaryEl = document.getElementById("c-commentary");
  const boxGrid = document.getElementById("c-box-grid");
  const waitingEl = document.getElementById("c-waiting");

  const confirmOverlay = document.getElementById("c-confirm");
  const confirmTitle = document.getElementById("confirm-title");
  const confirmBackBtn = document.getElementById("btn-confirm-back");
  const confirmOkBtn = document.getElementById("btn-confirm-ok");

  const sochLoOverlay = document.getElementById("c-sochlo");
  const sochLoLine = document.getElementById("c-sochlo-line");
  const sochLoBtn = document.getElementById("btn-c-sochlo");

  const overMascot = document.getElementById("over-mascot");
  const overTitle = document.getElementById("over-title");
  const overSub = document.getElementById("over-sub");

  const SESSION_KEY = "jeeto_controller_session";
  let session = (() => {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch { return null; }
  })();

  // A freshly scanned QR code wins over a session saved for an older room.
  if (initialRoom && session?.roomId !== initialRoom) session = null;

  if (initialRoom) joinRoomInput.value = initialRoom;
  else if (session?.roomId) joinRoomInput.value = session.roomId;

  let pendingBox = null;
  let selectionSent = false;
  let currentState = null;

  const cfg = window.JEETO_CONFIG || {};
  const isLocalOrigin = /^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(window.location.hostname);
  const canConnectBackend = isLocalOrigin || Boolean(cfg.backendUrl);
  // WebSocket first; fall back to HTTP polling on networks that block it.
  const socketOptions = { transports: ["websocket", "polling"], tryAllTransports: true };
  const socket = canConnectBackend && typeof io === "function"
    ? (cfg.backendUrl ? io(cfg.backendUrl, socketOptions) : io(socketOptions))
    : null;

  function setConn(online) {
    connPill.textContent = online ? "Connected" : "Reconnecting...";
    connPill.classList.toggle("is-online", online);
    connPill.classList.toggle("is-offline", !online);
  }

  function showOnly(view) {
    viewJoin.hidden = view !== "join";
    viewLobby.hidden = view !== "lobby";
    viewPlay.hidden = view !== "play";
    viewOver.hidden = view !== "over";
  }

  function saveSession(roomId, playerToken, playerId) {
    session = { roomId, playerToken, playerId };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  function renderState(state) {
    currentState = state;
    if (!session || !state) return;

    roomPill.textContent = `ROOM: ${state.roomId}`;
    const meLobby = state.players.find((p) => p.id === session.playerId);
    if (!meLobby) {
      sessionStorage.removeItem(SESSION_KEY);
      session = null;
      showOnly("join");
      return;
    }

    if (state.status === "waiting" || state.status === "ready") {
      showOnly("lobby");
      lobbyMascot.innerHTML = PlayerMascots.getMascotSvg(meLobby.mascot, "state-idle");
      lobbyWelcome.textContent = `Welcome, ${meLobby.name}!`;
      lobbyStatus.textContent = `${state.totalPlayers} / ${state.maxPlayers} players joined. Host ke start karne ka intezaar karo...`;
      return;
    }

    if (state.status === "finished" && state.match) {
      showOnly("over");
      const sorted = state.match.players.slice().sort((a, b) => b.score - a.score);
      const top = sorted[0];
      const meMatch = state.match.players.find((p) => p.id === session.playerId) || meLobby;
      overMascot.innerHTML = PlayerMascots.getMascotSvg(meMatch.mascot, meMatch.id === top.id ? "state-happy" : "state-idle");
      overTitle.textContent = meMatch.id === top.id ? "TUM JEET GAYE! 🏆" : `${top.name} Champion Bana!`;
      overSub.textContent = `Tumhara Score: ${meMatch.score} pts`;
      confirmOverlay.hidden = true;
      sochLoOverlay.hidden = true;
      return;
    }

    if (!state.match) return;
    showOnly("play");

    const m = state.match;
    const me = m.players.find((p) => p.id === session.playerId) || meLobby;
    const active = m.players[m.turnIndex];
    const isMyTurn = m.phase === "playing" && active && active.id === me.id;

    const sorted = m.players.slice().sort((a, b) => (b.score - a.score) || (a.joinOrder - b.joinOrder));
    const myRank = sorted.findIndex((p) => p.id === me.id) + 1;

    playMascot.innerHTML = PlayerMascots.getMascotSvg(me.mascot, isMyTurn ? "state-playful" : "state-idle");
    playName.textContent = me.name;
    playScore.textContent = `${me.score} pts`;
    playRank.textContent = `#${myRank}`;

    if (state.lastComment) {
      const who = state.lastComment.speaker === "donkey" ? "DONKEY" : "SHERU BHAI";
      commentaryEl.textContent = `${who}: ${state.lastComment.text}`;
      commentaryEl.hidden = false;
    }

    const locked = !isMyTurn || state.isProcessing || Boolean(state.pendingSochLo) || selectionSent;
    turnPanel.classList.toggle("is-my-turn", isMyTurn);
    turnPanel.classList.toggle("is-locked", !isMyTurn);

    if (m.phase === "revealing_remaining") {
      turnHeadline.textContent = "🔒 REMAINING BOXES KHUL RAHE HAIN!";
      turnSub.textContent = "TV screen dekho!";
    } else if (isMyTurn) {
      turnHeadline.textContent = "TUMHARI BAARI HAI! BOX SELECT KARO!";
      turnSub.textContent = "Neeche se koi bhi unopened box tap karo.";
    } else {
      turnHeadline.textContent = `🔒 ABHI ${active ? active.name.toUpperCase() : "..."} KI BAARI HAI!`;
      turnSub.textContent = "Thora sabr karo, tumhari baari bhi aaye gi.";
    }

    waitingEl.hidden = !(selectionSent || state.isProcessing);

    if (state.pendingSochLo && state.pendingSochLo.playerId === me.id) {
      sochLoLine.textContent = state.pendingSochLo.line;
      sochLoOverlay.hidden = false;
      confirmOverlay.hidden = true;
    } else {
      sochLoOverlay.hidden = true;
    }

    const unopened = m.boxes.filter((b) => b.state === "unopened");
    boxGrid.classList.toggle("is-disabled", locked);
    boxGrid.innerHTML = unopened
      .map((b) => `<button class="c-box-btn" type="button" data-box="${b.id}" ${locked ? "disabled" : ""}>${b.number}</button>`)
      .join("");
  }

  if (socket) {
    socket.on("connect", () => {
      setConn(true);
      if (session?.roomId && session?.playerToken) {
        socket.emit("player:join", { roomId: session.roomId, playerToken: session.playerToken }, (res) => {
          if (res?.ok) {
            saveSession(res.state.roomId, res.playerToken, res.playerId);
            renderState(res.state);
            return;
          }
          // The room is gone (for example the backend restarted): go back to the join form.
          sessionStorage.removeItem(SESSION_KEY);
          session = null;
          selectionSent = false;
          confirmOverlay.hidden = true;
          sochLoOverlay.hidden = true;
          joinError.textContent = res?.error || "Room nahi mila! Check code.";
          showOnly("join");
        });
      }
    });

    socket.on("disconnect", () => setConn(false));

    socket.on("room:state", (state) => {
      selectionSent = false;
      renderState(state);
    });
  } else {
    setConn(false);
    joinError.textContent = "Multiplayer backend configure nahi hua (BACKEND_URL).";
  }

  joinForm.addEventListener("submit", (e) => {
    e.preventDefault();
    joinError.textContent = "";
    const roomId = joinRoomInput.value.trim().toUpperCase();
    const name = joinNameInput.value.trim();
    if (!roomId) { joinError.textContent = "Room code likho!"; return; }
    if (!name) { joinError.textContent = "Apna naam likho!"; return; }

    if (!socket) { joinError.textContent = "Server unavailable."; return; }
    socket.emit("player:join", { roomId, name }, (res) => {
      if (!res?.ok) {
        joinError.textContent = res?.error || "Join nahi ho saka.";
        return;
      }
      saveSession(res.state.roomId, res.playerToken, res.playerId);
      renderState(res.state);
    });
  });

  boxGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-box]");
    if (!btn || btn.disabled || selectionSent) return;
    const boxId = Number(btn.dataset.box);
    pendingBox = boxId;
    confirmTitle.textContent = `BOX ${boxId + 1} SELECT KARNA HAI?`;
    confirmOverlay.hidden = false;
  });

  confirmBackBtn.addEventListener("click", () => {
    pendingBox = null;
    confirmOverlay.hidden = true;
  });

  confirmOkBtn.addEventListener("click", () => {
    if (pendingBox === null || !session) return;
    const boxId = pendingBox;
    pendingBox = null;
    confirmOverlay.hidden = true;
    selectionSent = true;
    if (currentState) renderState(currentState);

    socket.emit("player:select_box", {
      roomId: session.roomId,
      playerToken: session.playerToken,
      boxId
    }, (res) => {
      if (!res?.ok) {
        selectionSent = false;
        joinError.textContent = res?.error || "";
        if (currentState) renderState(currentState);
      }
    });
  });

  sochLoBtn.addEventListener("click", () => {
    if (!session) return;
    sochLoOverlay.hidden = true;
    selectionSent = true;
    socket.emit("player:confirm_sochlo", {
      roomId: session.roomId,
      playerToken: session.playerToken
    });
  });
})();
