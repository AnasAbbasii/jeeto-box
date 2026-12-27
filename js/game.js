(() => {
  const root = typeof window !== "undefined" ? window : globalThis;
  const MAX_PLAYERS = 5;
  const MIN_PLAYERS = 2;

  function createSetupState() {
    return { slots: Array(MAX_PLAYERS).fill(null) };
  }

  function getPlayers(state) {
    return state.slots.filter(Boolean);
  }

  function canStart(state) {
    return getPlayers(state).length >= MIN_PLAYERS;
  }

  function addPlayer(state, slotIndex, rawName) {
    const name = String(rawName || "").trim();
    if (!name) return { ok: false, error: "Please enter a player name." };
    if (slotIndex < 0 || slotIndex >= MAX_PLAYERS) return { ok: false, error: "Invalid slot." };
    if (state.slots[slotIndex]) return { ok: false, error: "Slot already taken." };
    if (getPlayers(state).length >= MAX_PLAYERS) return { ok: false, error: "Maximum 5 players allowed." };

    const lower = name.toLowerCase();
    if (state.slots.some((p) => p && p.toLowerCase() === lower)) {
      return { ok: false, error: "That name is already taken!" };
    }

    state.slots[slotIndex] = name;
    return { ok: true, name };
  }

  function removePlayer(state, slotIndex) {
    if (slotIndex < 0 || slotIndex >= MAX_PLAYERS) return false;
    state.slots[slotIndex] = null;
    return true;
  }

  root.GameSetup = {
    MAX_PLAYERS,
    MIN_PLAYERS,
    createSetupState,
    getPlayers,
    canStart,
    addPlayer,
    removePlayer
  };

  /* ---- Editable Gameplay Config & 30-Box Reward Pool ---- */
  const TOTAL_BOXES = 30;
  const PICKS_BY_PLAYERS = { 2: 11, 3: 8, 4: 6, 5: 5 };
  const SOCH_LO_CHANCE = 0.25;

  const REWARD_POOL = [
    // Big prizes (+200 to +500)
    { kind: "big", title: "Mega Jackpot!", icon: "🏆", value: 500 },
    { kind: "big", title: "Bumper Inaam!", icon: "💎", value: 350 },
    { kind: "big", title: "Cycle Mubarak!", icon: "🚲", value: 250 },
    { kind: "big", title: "Gold Coin!", icon: "🪙", value: 200 },
    // Medium prizes (+60 to +150)
    { kind: "medium", title: "Sheru Bhai Ka Autograph!", icon: "🦁", value: 150 },
    { kind: "medium", title: "Biryani Treat!", icon: "🍛", value: 120 },
    { kind: "medium", title: "Surprise Bonus!", icon: "🎁", value: 100 },
    { kind: "medium", title: "Ek Murghi!", icon: "🐔", value: 90 },
    { kind: "medium", title: "Cricket Bat!", icon: "🏏", value: 80 },
    { kind: "medium", title: "Chai Ka Cup!", icon: "☕", value: 70 },
    { kind: "medium", title: "Sweet Box!", icon: "🍬", value: 60 },
    { kind: "medium", title: "Party Pop!", icon: "🎉", value: 60 },
    // Small cash prizes (+10 to +50)
    { kind: "small", title: "Eidi Bonus!", icon: "💵", value: 50 },
    { kind: "small", title: "Lassi Glass!", icon: "🥛", value: 40 },
    { kind: "small", title: "Samosa Plate!", icon: "🥟", value: 40 },
    { kind: "small", title: "Lucky Star!", icon: "⭐", value: 30 },
    { kind: "small", title: "Chai Biscuit!", icon: "🍪", value: 30 },
    { kind: "small", title: "Pocket Change!", icon: "🪙", value: 20 },
    { kind: "small", title: "Mint Candy!", icon: "🍭", value: 20 },
    { kind: "small", title: "Tiny Spark!", icon: "✨", value: 10 },
    { kind: "small", title: "Bonus Token!", icon: "🎟️", value: 10 },
    // Empty boxes (0)
    { kind: "empty", title: "Khali Dabba!", icon: "💨", value: 0 },
    { kind: "empty", title: "Hawa Nikal Gayi!", icon: "🎈", value: 0 },
    { kind: "empty", title: "Kuch Nahi Mila!", icon: "📦", value: 0 },
    // Penalties & funny surprises (negative)
    { kind: "penalty", title: "Purana Joota!", icon: "👞", value: -40 },
    { kind: "penalty", title: "Gadha Mubarak!", icon: "🫏", value: -50 },
    { kind: "penalty", title: "Bijli Ka Bill!", icon: "⚡", value: -60 },
    { kind: "penalty", title: "Mirchi Lag Gayi!", icon: "🌶️", value: -30 },
    { kind: "penalty", title: "Challan Kat Gaya!", icon: "🚨", value: -80 },
    { kind: "penalty", title: "Oye Hoye Tax!", icon: "💸", value: -20 }
  ];

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function createMatch(playerInputs) {
    const entries = Array.isArray(playerInputs) ? playerInputs.slice(0, MAX_PLAYERS) : [];
    if (entries.length < MIN_PLAYERS) throw new Error("At least 2 players required.");

    const picksPerPlayer = PICKS_BY_PLAYERS[entries.length];
    const deck = shuffle(REWARD_POOL).slice(0, TOTAL_BOXES);
    const mascotOrder = shuffle(["panda", "fox", "monkey", "rabbit", "bear"]);

    return {
      players: entries.map((entry, idx) => {
        const isObj = entry && typeof entry === "object";
        return {
          id: isObj && entry.id !== undefined ? entry.id : idx,
          name: isObj ? entry.name : String(entry),
          mascot: isObj && entry.mascot ? entry.mascot : mascotOrder[idx],
          score: 0,
          picksUsed: 0,
          joinOrder: idx
        };
      }),
      unassignedMascots: mascotOrder.slice(entries.length),
      picksPerPlayer,
      totalPicks: entries.length * picksPerPlayer,
      picksMade: 0,
      turnIndex: 0,
      round: 1,
      leaderId: null,
      phase: "playing",
      boxes: deck.map((reward, idx) => ({
        id: idx,
        number: idx + 1,
        state: "unopened",
        openedBy: null,
        reward: { ...reward }
      }))
    };
  }

  function getRankedPlayers(match) {
    const sorted = match.players
      .slice()
      .sort((a, b) => (b.score - a.score) || (a.joinOrder - b.joinOrder));

    let currentRank = 1;
    return sorted.map((p, idx) => {
      if (idx > 0 && p.score < sorted[idx - 1].score) {
        currentRank = idx + 1;
      }
      return {
        ...p,
        rank: currentRank,
        isLeader: currentRank === 1 && match.picksMade > 0
      };
    });
  }

  function computeSoleOrTopLeader(match) {
    const ranked = getRankedPlayers(match);
    if (!ranked.length || match.picksMade === 0) return null;
    if (ranked.length > 1 && ranked[0].score === ranked[1].score) return null;
    return ranked[0].id;
  }

  function shouldTriggerSochLo(rng = Math.random) {
    return rng() < SOCH_LO_CHANCE;
  }

  function openBox(match, boxId) {
    if (!match || match.phase !== "playing") return null;
    const box = match.boxes[boxId];
    if (!box || box.state !== "unopened") return null;

    const player = match.players[match.turnIndex];
    if (!player || player.picksUsed >= match.picksPerPlayer) return null;

    const prevLeaderId = match.leaderId;

    box.state = "opened";
    box.openedBy = player.id;
    player.score += box.reward.value;
    player.picksUsed += 1;
    match.picksMade += 1;

    const nextLeaderId = computeSoleOrTopLeader(match);
    const overtook = nextLeaderId !== null && nextLeaderId !== prevLeaderId && prevLeaderId !== null;
    match.leaderId = nextLeaderId;

    const allDone = match.players.every((p) => p.picksUsed >= match.picksPerPlayer);
    if (allDone) {
      match.phase = "revealing_remaining";
    } else {
      match.turnIndex = (match.turnIndex + 1) % match.players.length;
      match.round = Math.floor(match.picksMade / match.players.length) + 1;
    }

    return {
      box,
      player,
      delta: box.reward.value,
      overtook,
      newLeader: nextLeaderId !== null ? match.players[nextLeaderId] : null,
      phase: match.phase
    };
  }

  function getRemainingBoxes(match) {
    return match.boxes.filter((b) => b.state === "unopened");
  }

  function revealRemainingBox(match, boxId) {
    if (!match || match.phase !== "revealing_remaining") return null;
    const box = match.boxes[boxId];
    if (!box || box.state !== "unopened") return null;
    box.state = "missed";
    return box;
  }

  function finishGame(match) {
    if (!match) return [];
    match.phase = "finished";
    const ranked = getRankedPlayers(match);
    const topScore = ranked[0].score;
    return ranked.filter((p) => p.score === topScore);
  }

  const engineApi = {
    TOTAL_BOXES,
    PICKS_BY_PLAYERS,
    SOCH_LO_CHANCE,
    REWARD_POOL,
    createMatch,
    getRankedPlayers,
    shouldTriggerSochLo,
    openBox,
    getRemainingBoxes,
    revealRemainingBox,
    finishGame
  };

  root.GameEngine = engineApi;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { GameSetup: root.GameSetup, GameEngine: engineApi };
  }
})();
