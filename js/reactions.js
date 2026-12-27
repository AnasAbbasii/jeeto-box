(() => {
  const THRESHOLDS = {
    JACKPOT_MIN: 200,
    BIG_MIN: 60,
    SMALL_MIN: 1
  };

  const FUNNY_BY_TITLE = {
    "Purana Joota!": [
      { host: "sheru", text: "MUBARAK HO! EK PURANA JUTTA! HAHAHA!" },
      { host: "donkey", text: "Haye Allah! Purana joota? Yeh kis ka hai?" }
    ],
    "Ek Murghi!": [
      { host: "donkey", text: "BHAI, MURGHI LE KAR KYA KAROGE?" },
      { host: "sheru", text: "Oye hoye! Aaj raat karahi pakay gi!" }
    ],
    "Gadha Mubarak!": [
      { host: "sheru", text: "GADHA MUBARAK! HAHAHA! Mera dost mil gaya!" },
      { host: "donkey", text: "OYE! Mujhe kyun beech mein laaye?!" }
    ],
    "Sheru Bhai Ka Autograph!": [
      { host: "sheru", text: "SHERU BHAI KA AUTOGRAPH! Sambhal ke rakhna!" },
      { host: "donkey", text: "Wah! Sheru Bhai ki sign ki bhi keemat hai!" }
    ],
    "Cycle Mubarak!": [
      { host: "donkey", text: "Wah Bhai Wah! Ab petrol ki tension khatam!" },
      { host: "sheru", text: "Full speed cycle! Kya qismat hai!" }
    ]
  };

  const POOLS = {
    beforeSelection: [
      { host: "donkey", text: "OYE! Aaj kis ki qismat chamkay gi?" },
      { host: "sheru", text: "Chalo bhai, dekhte hain andar kya chhupa hai!" }
    ],
    onSelect: [
      { host: "donkey", text: "Wah! Kya selection ki hai!" },
      { host: "sheru", text: "Bhai, abhi asli maza aaye ga!" }
    ],
    jackpot: [
      { host: "sheru", text: "OYE HOYE! AAJ TOH QISMAT KHUL GAYI!" },
      { host: "donkey", text: "BHAI NE TOH GAME HI PALAT DI!" },
      { host: "donkey", text: "FULL PAISA WASOOL! Haye Allah itne points!" },
      { host: "sheru", text: "SHERU BHAI BHI HAIRAN REH GAYA!" }
    ],
    big: [
      { host: "sheru", text: "Wah Bhai Wah! Kya baat hai!" },
      { host: "donkey", text: "Aaj toh maze hi maze hain!" },
      { host: "sheru", text: "Kismat ho toh aisi!" }
    ],
    small: [
      { host: "donkey", text: "Chalo bhai, kuch toh haath aaya!" },
      { host: "donkey", text: "Shukar hai khaali haath nahi gaye!" },
      { host: "sheru", text: "Thori si jeet bhi jeet hoti hai!" }
    ],
    empty: [
      { host: "donkey", text: "Haye Allah! Andar toh kuch bhi nahi!" },
      { host: "sheru", text: "Bhai, box khola ya hawa check ki?" },
      { host: "donkey", text: "Itni umeedein aur mila kuch bhi nahi!" }
    ],
    penalty: [
      { host: "sheru", text: "HAHAHA! BHAI, YEH KYA KAR DIYA?" },
      { host: "donkey", text: "OYE! BAZI ULTI PAR GAYI!" },
      { host: "sheru", text: "Sheru Bhai ko pehle hi shak tha!" },
      { host: "donkey", text: "Aaj toh qismat chhutti par hai!" }
    ],
    overtake: [
      { host: "sheru", text: "BAAZI PALAT GAYI!" },
      { host: "donkey", text: "OYE HOYE! NAYA LEADER MIL GAYA!" },
      { host: "sheru", text: "LEADER KI POSITION KHATRE MEIN HAI!" }
    ]
  };

  const lastPicked = new Map();

  function pickFrom(category, list) {
    if (!list || !list.length) return { host: "sheru", text: "Scene On Hai!" };
    if (list.length === 1) return list[0];
    const prev = lastPicked.get(category);
    const filtered = list.filter((item) => item.text !== prev);
    const choice = filtered[Math.floor(Math.random() * filtered.length)] || list[0];
    lastPicked.set(category, choice.text);
    return choice;
  }

  function getCategory(reward) {
    if (!reward) return "empty";
    if (reward.value >= THRESHOLDS.JACKPOT_MIN) return "jackpot";
    if (reward.value >= THRESHOLDS.BIG_MIN) return "big";
    if (reward.value >= THRESHOLDS.SMALL_MIN) return "small";
    if (reward.value === 0) return "empty";
    return "penalty";
  }

  function getOutcomeReaction(reward, overtook = false) {
    if (overtook) return { category: "overtake", ...pickFrom("overtake", POOLS.overtake) };
    if (reward && FUNNY_BY_TITLE[reward.title] && Math.random() < 0.75) {
      return { category: getCategory(reward), ...pickFrom(reward.title, FUNNY_BY_TITLE[reward.title]) };
    }
    const cat = getCategory(reward);
    return { category: cat, ...pickFrom(cat, POOLS[cat]) };
  }

  function getLine(category) {
    return pickFrom(category, POOLS[category]);
  }

  window.HostReactions = {
    THRESHOLDS,
    getCategory,
    getOutcomeReaction,
    getLine
  };
})();
