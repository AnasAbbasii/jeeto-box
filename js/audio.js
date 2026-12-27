(() => {
  const MUTE_KEY = "jeeto_muted";
  const AUDIO_FILES = {
    select: "assets/audio/select.mp3",
    open: "assets/audio/open.mp3",
    suspense: "assets/audio/suspense.mp3",
    prize: "assets/audio/prize.mp3",
    jackpot: "assets/audio/jackpot.mp3",
    empty: "assets/audio/empty.mp3",
    negative: "assets/audio/negative.mp3",
    overtake: "assets/audio/overtake.mp3",
    turn: "assets/audio/turn.mp3",
    sochlo: "assets/audio/sochlo.mp3",
    meme: "assets/audio/meme.mp3",
    bgm: "assets/audio/bgm.mp3"
  };

  let ctx = null;
  let muted = localStorage.getItem(MUTE_KEY) === "1";
  let bgm = null;
  const cache = new Map();

  function getContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = "triangle", delay = 0, gainVal = 0.14) {
    const c = getContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playSynth(name) {
    if (name === "select") {
      tone(520, 0.08, "triangle");
    } else if (name === "open") {
      tone(380, 0.1, "triangle", 0, 0.12);
      tone(560, 0.12, "triangle", 0.07, 0.12);
    } else if (name === "suspense" || name === "sochlo") {
      tone(220, 0.16, "sine", 0, 0.1);
      tone(290, 0.18, "sine", 0.1, 0.11);
    } else if (name === "prize") {
      tone(523, 0.12, "triangle", 0);
      tone(659, 0.14, "triangle", 0.09);
      tone(784, 0.2, "triangle", 0.18);
    } else if (name === "jackpot" || name === "overtake") {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, "triangle", i * 0.08, 0.12));
    } else if (name === "empty") {
      tone(280, 0.16, "sawtooth", 0, 0.06);
      tone(210, 0.22, "sawtooth", 0.12, 0.06);
    } else if (name === "negative") {
      tone(240, 0.16, "sawtooth", 0, 0.08);
      tone(150, 0.28, "sawtooth", 0.12, 0.08);
    } else if (name === "turn") {
      tone(440, 0.07, "sine", 0, 0.08);
    } else if (name === "meme") {
      tone(340, 0.12, "square", 0, 0.07);
      tone(480, 0.12, "square", 0.08, 0.07);
    }
  }

  function play(name) {
    if (muted || !AUDIO_FILES[name]) return;
    if (cache.has(name)) {
      const clip = cache.get(name).cloneNode();
      clip.play().catch(() => playSynth(name));
      return;
    }
    playSynth(name);
  }

  function unlock() {
    getContext();
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    if (bgm) {
      if (muted) bgm.pause();
      else bgm.play().catch(() => {});
    }
    return muted;
  }

  function startMusic() {
    if (muted || !AUDIO_FILES.bgm) return;
    if (!bgm) {
      bgm = new Audio(AUDIO_FILES.bgm);
      bgm.loop = true;
      bgm.volume = 0.25;
      bgm.addEventListener("error", () => { bgm = null; }, { once: true });
    }
    bgm.play().catch(() => {});
  }

  function preload(name) {
    const src = AUDIO_FILES[name];
    if (!src || cache.has(name)) return;
    const audio = new Audio(src);
    audio.addEventListener("canplaythrough", () => cache.set(name, audio), { once: true });
  }

  window.GameAudio = { unlock, play, toggleMute, isMuted, startMusic, preload, files: AUDIO_FILES };
})();
