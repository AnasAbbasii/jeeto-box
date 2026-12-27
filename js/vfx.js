(() => {
  const SHEETS = {
    "cartoon-pow": { src: "assets/vfx/cartoon-pow.png", w: 184, h: 144, cols: 6, frames: 33, fps: 30 },
    "collect-burst": { src: "assets/vfx/collect-burst.png", w: 112, h: 108, cols: 7, frames: 42, fps: 30 },
    "coin-spin": { src: "assets/vfx/coin-spin.png", w: 56, h: 56, cols: 7, frames: 48, fps: 30 },
    "firework-burst": { src: "assets/vfx/firework-burst.png", w: 240, h: 248, cols: 11, frames: 109, fps: 30 },
    "confetti": { src: "assets/vfx/confetti.png", w: 200, h: 140, cols: 9, frames: 103, fps: 30 }
  };

  const EVENT_MAP = {
    BOX_SELECTED: { sheet: "collect-burst", scale: 1.2, z: 24 },
    BOX_OPENED: { sheet: "collect-burst", scale: 1.35, z: 24 },
    PRIZE_REVEALED: { sheet: "coin-spin", scale: 1.4, z: 28 },
    BIG_REWARD: { sheet: "firework-burst", scale: 1.45, z: 28 },
    SMALL_REWARD: { sheet: "collect-burst", scale: 1.25, z: 28 },
    EMPTY_BOX: { sheet: "collect-burst", scale: 0.9, z: 26 },
    PENALTY: { sheet: "cartoon-pow", scale: 1.3, z: 28 },
    SCORE_INCREASED: { sheet: "coin-spin", scale: 1.0, z: 22 },
    SCORE_DECREASED: { sheet: "cartoon-pow", scale: 0.75, z: 22 },
    PLAYER_OVERTAKES: { sheet: "cartoon-pow", scale: 1.4, z: 29 },
    WINNER_ANNOUNCED: { sheet: "firework-burst", scale: 1.6, z: 29 },
    CELEBRATION_STARTED: { sheet: "confetti", scale: 2.0, z: 26 }
  };

  const MAX_ACTIVE = 4;
  let activeCount = 0;
  let preloaded = false;

  function preload() {
    if (preloaded) return;
    preloaded = true;
    Object.values(SHEETS).forEach((s) => {
      const img = new Image();
      img.src = s.src;
    });
  }

  function playSprite(cfg, x, y) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (activeCount >= MAX_ACTIVE) return;
    const spec = SHEETS[cfg.sheet];
    if (!spec) return;

    preload();
    activeCount += 1;

    const el = document.createElement("div");
    el.className = "vfx-sprite";
    el.setAttribute("aria-hidden", "true");
    el.style.width = `${spec.w}px`;
    el.style.height = `${spec.h}px`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.zIndex = String(cfg.z || 26);
    el.style.backgroundImage = `url("${spec.src}")`;
    el.style.transform = `translate(-50%, -50%) scale(${cfg.scale || 1})`;
    document.body.appendChild(el);

    const start = performance.now();
    const frameMs = 1000 / spec.fps;

    function tick(now) {
      const frame = Math.floor((now - start) / frameMs);
      if (frame >= spec.frames) {
        el.remove();
        activeCount = Math.max(0, activeCount - 1);
        return;
      }
      const col = frame % spec.cols;
      const row = Math.floor(frame / spec.cols);
      el.style.backgroundPosition = `${-col * spec.w}px ${-row * spec.h}px`;
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  function getAnchorCoords(targetEl) {
    if (targetEl && typeof targetEl.getBoundingClientRect === "function") {
      const r = targetEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
    }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  }

  function emit(eventName, targetEl = null) {
    const cfg = EVENT_MAP[eventName];
    if (!cfg) return;
    const { x, y } = getAnchorCoords(targetEl);
    playSprite(cfg, x, y);
  }

  window.VfxSystem = {
    EVENT_MAP,
    SHEETS,
    preload,
    emit
  };
})();
