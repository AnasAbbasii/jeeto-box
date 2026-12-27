(() => {
  const MASCOT_IDS = ["panda", "fox", "monkey", "rabbit", "bear"];

  const MASCOT_META = {
    panda: { name: "Panda", color: "#34d399" },
    fox: { name: "Fox", color: "#fb923c" },
    monkey: { name: "Monkey", color: "#ffd13b" },
    rabbit: { name: "Rabbit", color: "#ff8fab" },
    bear: { name: "Bear", color: "#38bdf8" }
  };

  function getFace(id) {
    if (id === "panda") {
      return `
        <circle cx="52" cy="48" r="18" fill="#1b1026"/>
        <circle cx="128" cy="48" r="18" fill="#1b1026"/>
        <ellipse cx="90" cy="84" rx="46" ry="42" fill="#ffffff" stroke="#1b1026" stroke-width="5"/>
        <ellipse cx="70" cy="80" rx="14" ry="16" transform="rotate(-14 70 80)" fill="#1b1026"/>
        <ellipse cx="110" cy="80" rx="14" ry="16" transform="rotate(14 110 80)" fill="#1b1026"/>
        <g class="m-eyes">
          <circle cx="71" cy="79" r="7" fill="#ffffff"/>
          <circle cx="73" cy="79" r="3.5" fill="#1b1026"/>
          <circle cx="109" cy="79" r="7" fill="#ffffff"/>
          <circle cx="107" cy="79" r="3.5" fill="#1b1026"/>
        </g>
        <ellipse cx="90" cy="95" rx="7" ry="5" fill="#1b1026"/>
        <path class="m-mouth" d="M78 103 Q90 114 102 103" fill="none" stroke="#1b1026" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="58" cy="98" rx="7" ry="4.5" fill="#ff8fab" opacity="0.75"/>
        <ellipse cx="122" cy="98" rx="7" ry="4.5" fill="#ff8fab" opacity="0.75"/>`;
    }
    if (id === "fox") {
      return `
        <path d="M46 72 L38 24 L76 52 Z" fill="#ea580c" stroke="#1b1026" stroke-width="5" stroke-linejoin="round"/>
        <path d="M134 72 L142 24 L104 52 Z" fill="#ea580c" stroke="#1b1026" stroke-width="5" stroke-linejoin="round"/>
        <path d="M50 64 L45 36 L68 54 Z" fill="#fff6dc"/>
        <path d="M130 64 L135 36 L112 54 Z" fill="#fff6dc"/>
        <path d="M40 84 C40 54, 140 54, 140 84 C140 112, 114 126, 90 126 C66 126, 40 112, 40 84 Z" fill="#fb923c" stroke="#1b1026" stroke-width="5"/>
        <path d="M44 92 C60 88, 76 102, 90 124 C104 102, 120 88, 136 92 C132 114, 112 126, 90 126 C68 126, 48 114, 44 92 Z" fill="#fff6dc"/>
        <g class="m-eyes">
          <ellipse cx="72" cy="80" rx="10" ry="11" fill="#ffffff" stroke="#1b1026" stroke-width="4"/>
          <circle cx="74" cy="80" r="5" fill="#1b1026"/>
          <ellipse cx="108" cy="80" rx="10" ry="11" fill="#ffffff" stroke="#1b1026" stroke-width="4"/>
          <circle cx="106" cy="80" r="5" fill="#1b1026"/>
        </g>
        <path d="M60 66 Q72 60 82 67" fill="none" stroke="#1b1026" stroke-width="4" stroke-linecap="round"/>
        <path d="M98 67 Q108 60 120 66" fill="none" stroke="#1b1026" stroke-width="4" stroke-linecap="round"/>
        <circle cx="90" cy="98" r="6" fill="#1b1026"/>
        <path class="m-mouth" d="M76 106 Q90 116 106 104" fill="none" stroke="#1b1026" stroke-width="4" stroke-linecap="round"/>`;
    }
    if (id === "monkey") {
      return `
        <circle cx="42" cy="82" r="16" fill="#d97706" stroke="#1b1026" stroke-width="5"/>
        <circle cx="42" cy="82" r="8" fill="#fde68a"/>
        <circle cx="138" cy="82" r="16" fill="#d97706" stroke="#1b1026" stroke-width="5"/>
        <circle cx="138" cy="82" r="8" fill="#fde68a"/>
        <path d="M84 44 C78 26, 98 24, 96 42 C104 28, 114 38, 102 48 Z" fill="#78350f" stroke="#1b1026" stroke-width="4" stroke-linejoin="round"/>
        <ellipse cx="90" cy="84" rx="44" ry="40" fill="#b45309" stroke="#1b1026" stroke-width="5"/>
        <path d="M56 76 C56 58, 124 58, 124 76 C130 96, 114 118, 90 118 C66 118, 50 96, 56 76 Z" fill="#fde68a"/>
        <g class="m-eyes">
          <ellipse cx="74" cy="78" rx="11" ry="12" fill="#ffffff" stroke="#1b1026" stroke-width="4"/>
          <circle cx="75" cy="79" r="5.5" fill="#1b1026"/>
          <ellipse cx="106" cy="78" rx="11" ry="12" fill="#ffffff" stroke="#1b1026" stroke-width="4"/>
          <circle cx="105" cy="79" r="5.5" fill="#1b1026"/>
        </g>
        <circle cx="84" cy="94" r="3" fill="#1b1026"/>
        <circle cx="96" cy="94" r="3" fill="#1b1026"/>
        <path class="m-mouth" d="M72 103 Q90 118 108 103" fill="none" stroke="#1b1026" stroke-width="4.5" stroke-linecap="round"/>`;
    }
    if (id === "rabbit") {
      return `
        <ellipse cx="68" cy="36" rx="13" ry="30" transform="rotate(-10 68 36)" fill="#ffffff" stroke="#1b1026" stroke-width="5"/>
        <ellipse cx="68" cy="38" rx="6" ry="19" transform="rotate(-10 68 38)" fill="#ff8fab"/>
        <ellipse cx="112" cy="36" rx="13" ry="30" transform="rotate(10 112 36)" fill="#ffffff" stroke="#1b1026" stroke-width="5"/>
        <ellipse cx="112" cy="38" rx="6" ry="19" transform="rotate(10 112 38)" fill="#ff8fab"/>
        <ellipse cx="90" cy="88" rx="44" ry="38" fill="#ffffff" stroke="#1b1026" stroke-width="5"/>
        <g class="m-eyes">
          <ellipse cx="72" cy="82" rx="10" ry="12" fill="#ffffff" stroke="#1b1026" stroke-width="4"/>
          <circle cx="73" cy="83" r="5.5" fill="#1b1026"/>
          <ellipse cx="108" cy="82" rx="10" ry="12" fill="#ffffff" stroke="#1b1026" stroke-width="4"/>
          <circle cx="107" cy="83" r="5.5" fill="#1b1026"/>
        </g>
        <ellipse cx="90" cy="96" rx="6.5" ry="4.5" fill="#ff4d6d"/>
        <path class="m-mouth" d="M78 104 Q90 114 102 104" fill="none" stroke="#1b1026" stroke-width="4" stroke-linecap="round"/>
        <rect x="85" y="106" width="10" height="7" rx="2" fill="#ffffff" stroke="#1b1026" stroke-width="2.5"/>`;
    }
    // bear
    return `
      <circle cx="52" cy="52" r="16" fill="#92400e" stroke="#1b1026" stroke-width="5"/>
      <circle cx="52" cy="52" r="7" fill="#fcd34d"/>
      <circle cx="128" cy="52" r="16" fill="#92400e" stroke="#1b1026" stroke-width="5"/>
      <circle cx="128" cy="52" r="7" fill="#fcd34d"/>
      <ellipse cx="90" cy="86" rx="46" ry="42" fill="#b45309" stroke="#1b1026" stroke-width="5"/>
      <ellipse cx="90" cy="98" rx="24" ry="18" fill="#fde68a" stroke="#1b1026" stroke-width="4"/>
      <g class="m-eyes">
        <ellipse cx="72" cy="76" rx="9" ry="10" fill="#ffffff" stroke="#1b1026" stroke-width="4"/>
        <circle cx="73" cy="77" r="5" fill="#1b1026"/>
        <ellipse cx="108" cy="76" rx="9" ry="10" fill="#ffffff" stroke="#1b1026" stroke-width="4"/>
        <circle cx="107" cy="77" r="5" fill="#1b1026"/>
      </g>
      <ellipse cx="90" cy="91" rx="7.5" ry="5" fill="#1b1026"/>
      <path class="m-mouth" d="M78 101 Q90 112 102 101" fill="none" stroke="#1b1026" stroke-width="4" stroke-linecap="round"/>`;
  }

  function getMascotSvg(id, extraClass = "") {
    const meta = MASCOT_META[id] || MASCOT_META.panda;
    const outfit = meta.color;
    return `
      <svg class="pmascot-svg ${extraClass}" viewBox="0 0 180 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="90" cy="196" rx="46" ry="8" fill="#1b1026" opacity="0.18"/>
        <g class="m-body">
          <rect x="62" y="164" width="18" height="28" rx="8" fill="#1b1026"/>
          <rect x="100" y="164" width="18" height="28" rx="8" fill="#1b1026"/>
          <path d="M52 126 C46 150, 52 172, 64 174 L116 174 C128 172, 134 150, 128 126 C116 114, 64 114, 52 126 Z" fill="${outfit}" stroke="#1b1026" stroke-width="5" stroke-linejoin="round"/>
          <path d="M74 124 L90 144 L106 124" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M52 132 C34 138, 30 156, 42 162" fill="none" stroke="#1b1026" stroke-width="10" stroke-linecap="round"/>
          <path d="M128 132 C146 138, 150 156, 138 162" fill="none" stroke="#1b1026" stroke-width="10" stroke-linecap="round"/>
        </g>
        <g class="m-head">${getFace(id)}</g>
      </svg>`;
  }

  window.PlayerMascots = {
    MASCOT_IDS,
    MASCOT_META,
    getMascotSvg
  };
})();
