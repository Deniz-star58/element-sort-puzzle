const MAX_LIVES = 5;
const EMPTY_TUBES = 2;
const AD_WAIT_SECONDS = 3;
const HEART_COST = 25;
const KEY_COST = 40;
const BEST_KEY = "element_sort_puzzle_best_v1";
const WALLET_KEY = "element_sort_puzzle_wallet_v1";

const ELEMENTS = {
  blue:    { label: "Su",     color: "#2563eb", glow: "0 0 10px rgba(37,99,235,0.6)" },
  red:     { label: "Ateş",   color: "#dc2626", glow: "0 0 10px rgba(220,38,38,0.6)" },
  green:   { label: "Doğa",   color: "#15803d", glow: "0 0 10px rgba(21,128,61,0.6)" },
  yellow:  { label: "Işık",   color: "#facc15", glow: "0 0 10px rgba(250,204,21,0.6)" },
  purple:  { label: "Gölge",  color: "#7c3aed", glow: "0 0 10px rgba(124,58,237,0.6)" },
  orange:  { label: "Lav",    color: "#f97316", glow: "0 0 10px rgba(249,115,22,0.6)" },
  ice:     { label: "Buz",    color: "#e0f2fe", glow: "0 0 10px rgba(224,242,254,0.65)" },
  coral:   { label: "Mercan", color: "#ec4899", glow: "0 0 10px rgba(236,72,153,0.6)" },
  emerald: { label: "Zümrüt", color: "#a3e635", glow: "0 0 10px rgba(163,230,53,0.6)" },
  gold:    { label: "Bronz",  color: "#92400e", glow: "0 0 10px rgba(146,64,14,0.6)" }
};
const COLOR_KEYS = Object.keys(ELEMENTS);

let levelNumber = 1;
let capacity = 4;
let tubes = new Array();
let selected = null;
let lives = MAX_LIVES;
let cleared = false;
let levelMoves = 0;
let targetMoves = 0;
let totalMoves = 0;
let totalStars = 0;
let passedLevels = 0;
let adBusy = false;
let coins = 0;
let keys = 0;
let extraHearts = 0;
let keyMode = false;
let shopReturn = "start";
let lastOverTitle = "Oyun Bitti";
let lastCanWatchAd = false;

const startScreen = document.getElementById("startScreen");
const gameScreen = document.getElementById("gameScreen");
const overScreen = document.getElementById("overScreen");
const shopScreen = document.getElementById("shopScreen");
const adScreen = document.getElementById("adScreen");
const adCountdown = document.getElementById("adCountdown");
const bestRecordEl = document.getElementById("bestRecord");
const walletStartEl = document.getElementById("walletStart");
const walletOverEl = document.getElementById("walletOver");
const shopWalletEl = document.getElementById("shopWallet");
const shopNoteEl = document.getElementById("shopNote");
const coinsTextEl = document.getElementById("coinsText");
const keyModeBtn = document.getElementById("keyModeBtn");
const useHeartBtn = document.getElementById("useHeartBtn");
const levelText = document.getElementById("levelText");
const heartsEl = document.getElementById("hearts");
const boardEl = document.getElementById("board");
const noteEl = document.getElementById("note");
const nextBtn = document.getElementById("nextBtn");
const overText = document.getElementById("overText");
const reviveBtn = document.getElementById("reviveBtn");
const reviveCoinBtn = document.getElementById("reviveCoinBtn");

function getReviveCoinCost(num) {
  return 20 + Math.floor((num - 1) / 5) * 15;
}

function loadWallet() {
  try {
    const raw = localStorage.getItem(WALLET_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    coins = Math.max(0, Number(parsed.coins) || 0);
    keys = Math.max(0, Number(parsed.keys) || 0);
    extraHearts = Math.max(0, Number(parsed.extraHearts) || 0);
  } catch (err) {
    coins = 0;
    keys = 0;
    extraHearts = 0;
  }
}

function saveWallet() {
  try {
    localStorage.setItem(WALLET_KEY, JSON.stringify({
      coins: coins,
      keys: keys,
      extraHearts: extraHearts
    }));
  } catch (err) {}
}

function updateWalletUI() {
  const stockText = coins + " Altın · " + keys + " Anahtar · " + extraHearts + " Yedek Can";
  if (walletStartEl) walletStartEl.textContent = stockText;
  if (walletOverEl) walletOverEl.textContent = stockText;
  if (shopWalletEl) shopWalletEl.textContent = stockText;
  if (coinsTextEl) coinsTextEl.textContent = coins + " Altın";
  if (keyModeBtn) {
    keyModeBtn.textContent = keyMode ? "Kilit Seç (" + keys + ")" : "Anahtar: " + keys;
    keyModeBtn.classList.toggle("active", keyMode);
  }
  if (useHeartBtn) {
    useHeartBtn.textContent = "Yedek Can: " + extraHearts;
    useHeartBtn.classList.toggle("active", extraHearts > 0 && lives < MAX_LIVES);
  }
}

function readBestRecord() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return { levels: 0, stars: 0 };
    const parsed = JSON.parse(raw);
    return {
      levels: Number(parsed.levels) || 0,
      stars: Number(parsed.stars) || 0
    };
  } catch (err) {
    return { levels: 0, stars: 0 };
  }
}

function saveBestRecord() {
  const cur = readBestRecord();
  const isBetter =
    passedLevels > cur.levels ||
    (passedLevels === cur.levels && totalStars > cur.stars);
  if (!isBetter) return;
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify({
      levels: passedLevels,
      stars: totalStars
    }));
  } catch (err) {}
}

function updateBestRecordUI() {
  if (!bestRecordEl) return;
  const best = readBestRecord();
  if (best.levels <= 0 && best.stars <= 0) {
    bestRecordEl.classList.add("hidden");
    return;
  }
  bestRecordEl.textContent = "En İyi: " + best.levels + " bölüm · " + best.stars + "★";
  bestRecordEl.classList.remove("hidden");
}

function show(screen) {
  startScreen.classList.add("hidden");
  gameScreen.classList.add("hidden");
  overScreen.classList.add("hidden");
  shopScreen.classList.add("hidden");
  adScreen.classList.add("hidden");
  screen.classList.remove("hidden");
  document.body.classList.toggle("in-game", screen === gameScreen);
}

function goToMenu() {
  keyMode = false;
  selected = null;
  updateWalletUI();
  updateBestRecordUI();
  show(startScreen);
}

function openShop(fromScreen) {
  shopReturn = fromScreen;
  shopNoteEl.textContent = "";
  updateWalletUI();
  show(shopScreen);
}

function closeShop() {
  updateWalletUI();
  if (shopReturn === "over") {
    showGameOver(lastOverTitle, lastCanWatchAd);
  } else {
    show(startScreen);
  }
}

function buyHeart() {
  if (coins < HEART_COST) {
    shopNoteEl.textContent = "Yeterli altın yok";
    return;
  }
  coins -= HEART_COST;
  extraHearts += 1;
  saveWallet();
  updateWalletUI();
  shopNoteEl.textContent = "+1 yedek can eklendi";
}

function buyKey() {
  if (coins < KEY_COST) {
    shopNoteEl.textContent = "Yeterli altın yok";
    return;
  }
  coins -= KEY_COST;
  keys += 1;
  saveWallet();
  updateWalletUI();
  shopNoteEl.textContent = "+1 anahtar eklendi";
}

function useStoredHeart() {
  if (cleared) return;
  if (extraHearts <= 0) {
    noteEl.textContent = "Yedek can yok · Marketten alabilirsin";
    render();
    return;
  }
  if (lives >= MAX_LIVES) {
    noteEl.textContent = "Canların zaten dolu";
    render();
    return;
  }
  extraHearts -= 1;
  lives = MAX_LIVES;
  saveWallet();
  noteEl.textContent = "Yedek can kullanıldı · Canlar doldu";
  render();
}
function toggleKeyMode() {
  if (cleared) return;
  if (keyMode) {
    keyMode = false;
    noteEl.textContent = "";
    render();
    return;
  }
  if (keys <= 0) {
    noteEl.textContent = "Anahtar yok · Marketten alabilirsin";
    render();
    return;
  }
  selected = null;
  keyMode = true;
  noteEl.textContent = "Açmak istediğin ? katmanına dokun";
  render();
}

function getThreeStarLimit(num, ideal) {
  let ratio = 1.5;
  if (num >= 20) ratio = 4 / 3;
  else if (num >= 10) ratio = 1.4;
  return Math.max(ideal, Math.round(ideal * ratio));
}

function calculateStars(num, moves, ideal) {
  const threeLimit = getThreeStarLimit(num, ideal);
  const twoLimit = Math.round(threeLimit * 1.35);
  if (moves <= threeLimit) return 3;
  if (moves <= twoLimit) return 2;
  return 1;
}

function showGameOver(title, canWatchAd) {
  lastOverTitle = title;
  lastCanWatchAd = canWatchAd;
  keyMode = false;
  saveBestRecord();
  updateBestRecordUI();
  updateWalletUI();
  overText.textContent = title + " · " + passedLevels + " bölüm · " + totalStars + "★ · " + totalMoves + " hamle";
  reviveBtn.classList.toggle("hidden", !canWatchAd);
  if (reviveCoinBtn) {
    const cost = getReviveCoinCost(levelNumber);
    reviveCoinBtn.textContent = "Altınla Doğ (" + cost + " Altın)";
    reviveCoinBtn.classList.toggle("hidden", !canWatchAd);
  }
  show(overScreen);
}

function reviveWithCoins() {
  const cost = getReviveCoinCost(levelNumber);
  if (coins < cost) {
    if (walletOverEl) {
      walletOverEl.textContent = "Yetersiz altın · Gereken: " + cost + " Altın";
    }
    return;
  }
  coins -= cost;
  lives = MAX_LIVES;
  selected = null;
  saveWallet();
  noteEl.textContent = cost + " altınla doğdun · Canlar doldu";
  show(gameScreen);
  render();
}

function watchAdForLives() {
  if (adBusy) return;
  adBusy = true;

  let left = AD_WAIT_SECONDS;
  adCountdown.textContent = String(left);
  show(adScreen);

  const timer = setInterval(function () {
    left -= 1;
    if (left <= 0) {
      clearInterval(timer);
      adBusy = false;
      lives = MAX_LIVES;
      selected = null;
      noteEl.textContent = "Canlar yenilendi";
      show(gameScreen);
      render();
    } else {
      adCountdown.textContent = String(left);
    }
  }, 1000);
}

function isFullSame(t) {
  return t.length === capacity && t.every(function (item) {
    return !item.fog && item.key === t.at(0).key;
  });
}

function canTransfer(fromIdx, toIdx) {
  if (fromIdx === toIdx) return false;
  const from = tubes.at(fromIdx);
  const to = tubes.at(toIdx);
  if (from.length === 0 || to.length >= capacity || isFullSame(from)) return false;
  const topFrom = from.at(from.length - 1);
  if (topFrom.fog) return false;
  if (to.length > 0 && to.at(to.length - 1).fog) return false;
  return true;
}

function hasMove() {
  for (let i = 0; i < tubes.length; i++) {
    for (let j = 0; j < tubes.length; j++) {
      if (canTransfer(i, j)) return true;
    }
  }
  return false;
}

function isSolvedState(list) {
  return list.every(function (t) {
    return t.length === 0 || isFullSame(t);
  });
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr.at(i);
    arr[i] = arr.at(j);
    arr[j] = tmp;
  }
  return arr;
}

function countSameAdjacent(tubeKeys) {
  let pairs = 0;
  for (let i = 1; i < tubeKeys.length; i++) {
    if (tubeKeys.at(i) === tubeKeys.at(i - 1)) pairs += 1;
  }
  return pairs;
}

function getColorCount(num) {
  if (num === 1) return 3;
  if (num === 2) return 4;
  if (num <= 4) return 5;
  if (num <= 7) return 6;
  if (num <= 11) return 7;
  if (num <= 16) return 8;
  if (num <= 22) return 9;
  return 10;
}

function getMaxFogDepth(num, cap) {
  let raw = 1;
  if (num >= 18) raw = 5;
  else if (num >= 10) raw = 4;
  else if (num >= 4) raw = 3;
  else if (num >= 2) raw = 2;
  return Math.min(raw, cap - 1);
}

function buildFogDepths(filledCount, num, cap) {
  const maxDepth = getMaxFogDepth(num, cap);
  const minDepth = Math.min(maxDepth, maxDepth >= 3 ? 2 : 1);
  const totalTubes = filledCount + EMPTY_TUBES;
  const foggedTubeCount = Math.min(filledCount, Math.max(1, Math.round(totalTubes * 0.62)));

  const depths = Array(filledCount).fill(0);
  const indices = new Array();
  for (let i = 0; i < filledCount; i++) {
    indices.push(i);
  }
  const chosenIndices = shuffle(indices).slice(0, foggedTubeCount);

  chosenIndices.forEach(function (tubeIdx, pos) {
    if (pos === 0) {
      depths[tubeIdx] = maxDepth;
    } else {
      depths[tubeIdx] = minDepth + Math.floor(Math.random() * (maxDepth - minDepth + 1));
    }
  });

  return depths;
}

function estimateOptimalMoves(tubeList, cap) {
  const startCols = tubeList.map(function (t) {
    return t.map(function (item) {
      return item.key;
    });
  });
  const totalTubes = startCols.length;

  function isColDone(col) {
    if (col.length !== cap) return false;
    for (let i = 1; i < cap; i++) {
      if (col.at(i) !== col.at(0)) return false;
    }
    return true;
  }

  function heuristic(cols) {
    let transitions = 0;
    let unsealed = 0;
    for (let i = 0; i < totalTubes; i++) {
      const col = cols.at(i);
      if (col.length === 0) continue;
      if (!isColDone(col)) unsealed += 1;
      for (let k = 1; k < col.length; k++) {
        if (col.at(k) !== col.at(k - 1)) transitions += 1;
      }
    }
    return transitions + unsealed;
  }

  function encode(cols) {
    return cols.map(function (c) {
      return c.join(",");
    }).sort().join("|");
  }

  const visited = new Set([encode(startCols)]);
  const frontier = [{ cols: startCols, g: 0, hp: 2, f: heuristic(startCols) }];
  let explored = 0;
  const maxNodes = 4500;

  while (frontier.length > 0 && explored < maxNodes) {
    let bestIdx = 0;
    for (let i = 1; i < frontier.length; i++) {
      if (frontier.at(i).f < frontier.at(bestIdx).f) bestIdx = i;
    }
    const cur = frontier.splice(bestIdx, 1).at(0);
    explored += 1;

    if (cur.cols.every(function (c) {
      return c.length === 0 || isColDone(c);
    })) {
      return cur.g;
    }

    for (let i = 0; i < totalTubes; i++) {
      const from = cur.cols.at(i);
      if (from.length === 0 || isColDone(from)) continue;
      const color = from.at(from.length - 1);
      let run = 1;
      while (run < from.length && from.at(from.length - 1 - run) === color) {
        run += 1;
      }

      for (let j = 0; j < totalTubes; j++) {
        if (i === j) continue;
        const to = cur.cols.at(j);
        if (to.length >= cap) continue;
        if (to.length === 0 && run === from.length) continue;

        const nextCols = cur.cols.map(function (c) {
          return c.slice();
        });
        const src = nextCols.at(i);
        const dst = nextCols.at(j);
        let nextHp = cur.hp;
        let penalty = 0;

        if (dst.length === 0 || dst.at(dst.length - 1) === color) {
          let moved = 0;
          while (moved < run && dst.length < cap) {
            dst.push(src.pop());
            moved += 1;
          }
        } else {
          const repeated = dst.includes(color);
          if (repeated) {
            if (nextHp <= 0) continue;
            nextHp -= 1;
            penalty = 3;
          } else {
            penalty = 1.2;
          }
          dst.push(src.pop());
        }

        const key = encode(nextCols);
        if (visited.has(key)) continue;
        visited.add(key);

        const nextG = cur.g + 1;
        frontier.push({
          cols: nextCols,
          g: nextG,
          hp: nextHp,
          f: nextG + heuristic(nextCols) * 1.4 + penalty
        });
      }
    }
  }

  let fallback = 0;
  startCols.forEach(function (col) {
    for (let k = 1; k < col.length; k++) {
      if (col.at(k) !== col.at(k - 1)) fallback += 1;
    }
    if (col.length > 0) fallback += 1;
  });
  return fallback;
}

function generateLevel(num) {
  capacity = num <= 2 ? 4 : num <= 4 ? 5 : 6;
  const colorCount = getColorCount(num);
  const picked = shuffle(COLOR_KEYS.slice()).slice(0, colorCount);

  let bestColumns = null;
  let bestScore = Infinity;

  for (let attempt = 0; attempt < 250; attempt++) {
    const pool = new Array();
    picked.forEach(function (key) {
      for (let k = 0; k < capacity; k++) pool.push(key);
    });
    shuffle(pool);

    const cols = new Array();
    let score = 0;
    for (let t = 0; t < colorCount; t++) {
      const col = pool.slice(t * capacity, (t + 1) * capacity);
      const uniqueCount = new Set(col).size;
      const adj = countSameAdjacent(col);
      score += adj * 4 + (uniqueCount < Math.min(colorCount, 3) ? 10 : 0);
      cols.push(col);
    }

    if (score < bestScore) {
      bestScore = score;
      bestColumns = cols;
      if (score === 0) break;
    }
  }

  const fogDepths = buildFogDepths(colorCount, num, capacity);
  const result = bestColumns.map(function (col, tubeIdx) {
    return col.map(function (key, layerIdx) {
      return {
        key: key,
        fog: layerIdx < fogDepths.at(tubeIdx)
      };
    });
  });
  for (let e = 0; e < EMPTY_TUBES; e++) {
    result.push(new Array());
  }
  return result;
}

function startRun() {
  lives = MAX_LIVES;
  totalMoves = 0;
  totalStars = 0;
  passedLevels = 0;
  keyMode = false;
  loadLevel(1);
  show(gameScreen);
}

function nextLevel() {
  loadLevel(levelNumber + 1);
}

function loadLevel(num) {
  levelNumber = num;
  levelMoves = 0;
  keyMode = false;
  const refilled = num % 10 === 0 && lives < MAX_LIVES;
  if (num % 10 === 0) {
    lives = MAX_LIVES;
  }
  tubes = generateLevel(num);
  targetMoves = estimateOptimalMoves(tubes, capacity);
  selected = null;
  cleared = false;
  noteEl.textContent = refilled ? "Bölüm " + num + " · Canlar doldu" : "";
  nextBtn.classList.add("hidden");
  render();
}

function unlockFogLayer(tubeIdx, layerIdx) {
  if (!keyMode || keys <= 0) return;
  const item = tubes.at(tubeIdx).at(layerIdx);
  if (!item || !item.fog) return;
  item.fog = false;
  keys -= 1;
  keyMode = false;
  saveWallet();
  noteEl.textContent = "Kilit açıldı · " + ELEMENTS[item.key].label;
  render();
}

function onTubeClick(idx) {
  if (cleared || keyMode) return;

  if (selected === null) {
    if (tubes.at(idx).length > 0 && !isFullSame(tubes.at(idx))) {
      selected = idx;
      render();
    }
    return;
  }

  if (selected === idx) {
    selected = null;
    render();
    return;
  }

  if (!canTransfer(selected, idx)) {
    selected = null;
    noteEl.textContent = "Tüp dolu";
    render();
    return;
  }

  const from = tubes.at(selected);
  const to = tubes.at(idx);
  const color = from.at(from.length - 1).key;
  const topTo = to.length > 0 ? to.at(to.length - 1) : null;
  let statusMsg = "";

  if (!topTo || topTo.key === color) {
    while (
      from.length > 0 &&
      !from.at(from.length - 1).fog &&
      from.at(from.length - 1).key === color &&
      to.length < capacity
    ) {
      to.push(from.pop());
    }
  } else {
    const alreadyInTube = to.some(function (item) {
      return !item.fog && item.key === color;
    });
    to.push(from.pop());
    if (alreadyInTube) {
      lives -= 1;
      statusMsg = "Tekrar eden renk · 1 kalp gitti";
    } else {
      statusMsg = "Konak hamlesi";
    }
  }

  levelMoves += 1;
  totalMoves += 1;

  if (from.length > 0 && from.at(from.length - 1).fog) {
    from.at(from.length - 1).fog = false;
  }

  selected = null;

  if (lives <= 0) {
    showGameOver("Oyun Bitti", true);
    return;
  }

  if (isFullSame(to)) {
    if (color === "blue" && lives < MAX_LIVES) {
      lives += 1;
      statusMsg = "Su · +1 can";
    } else {
      statusMsg = ELEMENTS[color].label;
    }
  }

  noteEl.textContent = statusMsg;

  if (isSolvedState(tubes)) {
    cleared = true;
    passedLevels += 1;
    const stars = calculateStars(levelNumber, levelMoves, targetMoves);
    const reward = stars * 10;
    coins += reward;
    totalStars += stars;
    saveWallet();
    saveBestRecord();
    updateBestRecordUI();
    const starText = "★".repeat(stars) + "☆".repeat(3 - stars);
    const limit3 = getThreeStarLimit(levelNumber, targetMoves);
    noteEl.textContent = starText + " · +" + reward + " altın · " + levelMoves + " hamle (3★: " + limit3 + ")";
    nextBtn.classList.remove("hidden");
  } else if (!hasMove()) {
    showGameOver("Hamle Kalmadı", false);
    return;
  }

  render();
}

function render() {
  const limit3 = getThreeStarLimit(levelNumber, targetMoves);
  levelText.textContent = "Bölüm " + levelNumber + " · Hamle " + levelMoves + " / " + limit3;
  heartsEl.textContent = "♥".repeat(lives) + "♡".repeat(MAX_LIVES - lives);
  updateWalletUI();
  boardEl.innerHTML = "";

  tubes.forEach(function (tube, idx) {
    const tubeEl = document.createElement("div");
    let cls = "tube";
    if (selected === idx) cls += " selected";
    if (isFullSame(tube)) cls += " done";
    tubeEl.className = cls;
    tubeEl.addEventListener("click", function () {
      onTubeClick(idx);
    });

    tube.forEach(function (item, layerIdx) {
      const layer = document.createElement("div");
      if (item.fog) {
        layer.className = keyMode ? "liquid fog key-target" : "liquid fog";
        layer.textContent = "?";
        layer.addEventListener("click", function (ev) {
          if (!keyMode) return;
          ev.stopPropagation();
          unlockFogLayer(idx, layerIdx);
        });
      } else {
        const el = ELEMENTS[item.key];
        layer.className = "liquid";
        layer.style.background = el.color;
        layer.style.boxShadow = el.glow;
      }
      tubeEl.appendChild(layer);
    });

    boardEl.appendChild(tubeEl);
  });
}

loadWallet();
updateWalletUI();
updateBestRecordUI();

const SOUND_KEY = "element_sort_puzzle_sound_v1";
let soundEnabled = true;
let audioCtx = null;

try {
  soundEnabled = localStorage.getItem(SOUND_KEY) !== "0";
} catch (err) {
  soundEnabled = true;
}

const soundBtn = document.createElement("button");
soundBtn.id = "soundBtn";
soundBtn.className = "pill-btn";
soundBtn.addEventListener("click", toggleSound);
const toolsBar = document.querySelector(".tools-row");
if (toolsBar) {
  toolsBar.appendChild(soundBtn);
}

function updateSoundBtn() {
  soundBtn.textContent = soundEnabled ? "Ses: Açık" : "Ses: Kapalı";
  soundBtn.classList.toggle("active", soundEnabled);
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  try {
    localStorage.setItem(SOUND_KEY, soundEnabled ? "1" : "0");
  } catch (err) {}
  updateSoundBtn();
  if (soundEnabled) {
    playTone(520, 0.08, "sine", 0.06);
  }
}

function playTone(freq, dur, type, vol, delay) {
  if (!soundEnabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t0 = audioCtx.currentTime + (delay || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol || 0.06, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  } catch (err) {}
}

function vibratePattern(pattern) {
  if (!soundEnabled || !navigator.vibrate) return;
  try {
    navigator.vibrate(pattern);
  } catch (err) {}
}

const baseOnTubeClick = onTubeClick;
onTubeClick = function (idx) {
  const prevLives = lives;
  const prevMoves = levelMoves;
  const prevCleared = cleared;
  baseOnTubeClick(idx);

  if (levelMoves > prevMoves) {
    if (!prevCleared && cleared) {
      playTone(523, 0.12, "triangle", 0.08, 0);
      playTone(659, 0.12, "triangle", 0.08, 0.1);
      playTone(784, 0.18, "triangle", 0.09, 0.2);
      vibratePattern([35, 40, 65]);
    } else if (lives < prevLives) {
      playTone(180, 0.18, "sawtooth", 0.07, 0);
      vibratePattern([35, 45, 35]);
    } else if (tubes.at(idx) && isFullSame(tubes.at(idx))) {
      playTone(620, 0.14, "sine", 0.07, 0);
      playTone(840, 0.16, "sine", 0.07, 0.08);
      vibratePattern(30);
    } else {
      playTone(420, 0.07, "sine", 0.05, 0);
      vibratePattern(14);
    }
  }
};

updateSoundBtn();

let surpriseStops = {};

function getSurpriseStop(blockIndex) {
  if (blockIndex < 0) return -1;
  if (!surpriseStops[blockIndex]) {
    const base = blockIndex * 5;
    surpriseStops[blockIndex] = base + 1 + Math.floor(Math.random() * 4);
  }
  return surpriseStops[blockIndex];
}

function getStopBadge(num) {
  if (num % 5 === 0) return "+5A";
  const block = Math.floor((num - 1) / 5);
  if (num === getSurpriseStop(block)) return "?";
  return "+1A";
}

const metroBar = document.createElement("div");
metroBar.id = "metroStops";
metroBar.style.cssText =
  "width:100%;display:flex;align-items:center;justify-content:space-between;gap:6px;" +
  "margin:0 0 12px;padding:7px 8px;border-radius:12px;" +
  "background:rgba(15,38,36,0.82);border:1px solid rgba(212,175,55,0.32);";

if (boardEl && boardEl.parentNode) {
  boardEl.parentNode.insertBefore(metroBar, boardEl);
}

function renderMetroStops() {
  if (!metroBar) return;
  metroBar.innerHTML = "";
  for (let offset = 0; offset < 5; offset++) {
    const num = levelNumber + offset;
    const isNow = offset === 0;
    const isMajor = num % 5 === 0;
    const stop = document.createElement("div");
    stop.style.cssText =
      "flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;" +
      "padding:5px 2px;border-radius:9px;font-size:11px;line-height:1.15;" +
      "border:1px solid " + (isNow ? "#fde047" : isMajor ? "rgba(212,175,55,0.55)" : "rgba(226,232,240,0.16)") + ";" +
      "background:" + (isNow ? "rgba(212,175,55,0.22)" : "rgba(8,16,24,0.45)") + ";" +
      "color:" + (isNow || isMajor ? "#fef3c7" : "#cbd5e1") + ";";
    const numEl = document.createElement("strong");
    numEl.textContent = String(num);
    const badgeEl = document.createElement("span");
    badgeEl.textContent = getStopBadge(num);
    badgeEl.style.fontSize = "10px";
    badgeEl.style.color = isMajor ? "#facc15" : badgeEl.textContent === "?" ? "#7dd3fc" : "#fde68a";
    stop.appendChild(numEl);
    stop.appendChild(badgeEl);
    metroBar.appendChild(stop);
  }
}

const metroBaseStartRun = startRun;
startRun = function () {
  surpriseStops = {};
  metroBaseStartRun();
};

const metroBaseRender = render;
render = function () {
  metroBaseRender();
  renderMetroStops();
};

const metroBaseClick = onTubeClick;
onTubeClick = function (idx) {
  const wasCleared = cleared;
  const prevStars = totalStars;
  metroBaseClick(idx);
  if (!wasCleared && cleared) {
    const notes = [];
    const gainedStars = totalStars - prevStars;
    if (gainedStars === 3) {
      totalStars += 1;
      notes.push("+1★ bonus");
    }
    if (levelNumber % 5 === 0) {
      coins += 5;
      notes.push("Durak " + levelNumber + ": +5 altın");
    } else {
      coins += 1;
      notes.push("+1 altın");
      const block = Math.floor((levelNumber - 1) / 5);
      if (levelNumber === getSurpriseStop(block)) {
        if (Math.random() < 0.5) {
          extraHearts += 1;
          notes.push("Sürpriz: +1 Yedek Can");
        } else {
          keys += 1;
          notes.push("Sürpriz: +1 Anahtar");
        }
      }
    }
    if (notes.length > 0) {
      saveWallet();
      saveBestRecord();
      updateBestRecordUI();
      updateWalletUI();
      noteEl.textContent += " · " + notes.join(" · ");
    }
  }
};

renderMetroStops();

const bgLayer = document.querySelector(".winter-bg");
if (bgLayer && !bgLayer.querySelector(".bg-extra-tree")) {
  [
    { left: "14%", scale: "0.72" },
    { left: "27%", scale: "0.56" },
    { left: "71%", scale: "0.62" },
    { left: "84%", scale: "0.76" }
  ].forEach(function (cfg) {
    const t = document.createElement("div");
    t.className = "tree bg-extra-tree";
    t.style.left = cfg.left;
    t.style.transform = "scale(" + cfg.scale + ")";
    bgLayer.appendChild(t);
  });
  [
    { bottom: "42px", dur: "9.5s", delay: "-1s" },
    { bottom: "68px", dur: "12.5s", delay: "-5.5s" },
    { bottom: "32px", dur: "11s", delay: "-8s" }
  ].forEach(function (cfg) {
    const track = document.createElement("div");
    track.className = "bg-elf-track";
    track.style.bottom = cfg.bottom;
    track.style.animationDuration = cfg.dur;
    track.style.animationDelay = cfg.delay;
    const runner = document.createElement("div");
    runner.className = "runner-elf";
    runner.style.left = "0";
    runner.style.top = "0";
    track.appendChild(runner);
    bgLayer.appendChild(track);
  });
}

let prevDoneMask = [];
let freshSealedIdx = -1;

const sealBaseRender = render;
render = function () {
  const curDoneMask = tubes.map(function (t) {
    return isFullSame(t);
  });
  freshSealedIdx = -1;
  if (prevDoneMask.length === curDoneMask.length) {
    for (let i = 0; i < curDoneMask.length; i++) {
      if (curDoneMask[i] && !prevDoneMask[i]) {
        freshSealedIdx = i;
        break;
      }
    }
  }
  prevDoneMask = curDoneMask;
  sealBaseRender();
  if (freshSealedIdx >= 0 && boardEl && boardEl.children[freshSealedIdx]) {
    boardEl.children[freshSealedIdx].classList.add("seal-now");
  }
};

document.addEventListener("click", function (ev) {
  const btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
  if (!btn || btn.id === "soundBtn") return;
  playTone(520, 0.055, "sine", 0.05, 0);
  vibratePattern(10);
});

const bgmTracks = [
  {
    name: "Deck the Halls",
    notes: [
      [784, 0.36], [698, 0.14], [659, 0.24], [587, 0.24],
      [523, 0.24], [587, 0.24], [659, 0.24], [523, 0.24],
      [587, 0.14], [659, 0.14], [698, 0.14], [587, 0.14],
      [659, 0.36], [587, 0.14], [523, 0.24], [494, 0.24], [523, 0.44],
      [0, 0.18],
      [784, 0.36], [698, 0.14], [659, 0.24], [587, 0.24],
      [523, 0.24], [587, 0.24], [659, 0.24], [523, 0.24],
      [587, 0.14], [659, 0.14], [698, 0.14], [587, 0.14],
      [659, 0.36], [587, 0.14], [523, 0.24], [494, 0.24], [523, 0.48],
      [0, 0.42]
    ]
  },
  {
    name: "Merry Christmas",
    notes: [
      [523, 0.32], [698, 0.32], [698, 0.16], [784, 0.16], [698, 0.16], [659, 0.16],
      [587, 0.32], [587, 0.32], [587, 0.32],
      [784, 0.32], [784, 0.16], [880, 0.16], [784, 0.16], [698, 0.16],
      [659, 0.32], [523, 0.32], [523, 0.32],
      [880, 0.32], [880, 0.16], [932, 0.16], [880, 0.16], [784, 0.16],
      [698, 0.32], [587, 0.32], [523, 0.16], [523, 0.16],
      [587, 0.32], [784, 0.32], [659, 0.32],
      [698, 0.62], [0, 0.42]
    ]
  },
  {
    name: "Silent Night",
    notes: [
      [392, 0.46], [440, 0.16], [392, 0.3], [330, 0.72],
      [392, 0.46], [440, 0.16], [392, 0.3], [330, 0.72],
      [587, 0.56], [587, 0.28], [494, 0.72],
      [523, 0.56], [523, 0.28], [392, 0.72],
      [440, 0.56], [440, 0.28], [523, 0.46], [494, 0.16], [440, 0.3],
      [392, 0.46], [440, 0.16], [392, 0.3], [330, 0.72],
      [0, 0.45]
    ]
  },
  {
    name: "O Christmas Tree",
    notes: [
      [392, 0.26], [523, 0.38], [523, 0.16], [523, 0.42],
      [587, 0.26], [659, 0.38], [659, 0.16], [659, 0.42],
      [659, 0.24], [587, 0.24], [659, 0.24], [698, 0.42],
      [494, 0.42], [587, 0.42], [523, 0.62],
      [0, 0.42]
    ]
  }
    ,
  {
    name: "Korsan Ruhu",
    notes: [
      [294, 0.13], [330, 0.13], [349, 0.22], [349, 0.13],
      [349, 0.13], [392, 0.13], [440, 0.22], [440, 0.13],
      [440, 0.13], [466, 0.13], [440, 0.2], [392, 0.13],
      [349, 0.13], [330, 0.13], [294, 0.28], [262, 0.14],
      [294, 0.13], [349, 0.13], [440, 0.22], [523, 0.13],
      [466, 0.13], [440, 0.13], [392, 0.22], [349, 0.13],
      [330, 0.13], [349, 0.13], [330, 0.2], [262, 0.13],
      [294, 0.34], [0, 0.22]
    ]
  }
    ,
  {
    name: "Kış Fırtınası",
    wave: "triangle",
    notes: [
      [330, 0.12], [330, 0.12], [494, 0.2], [440, 0.12],
      [392, 0.12], [370, 0.12], [330, 0.2], [294, 0.12],
      [330, 0.12], [392, 0.12], [494, 0.2], [587, 0.12],
      [523, 0.12], [494, 0.12], [440, 0.26], [0, 0.1]
    ]
  },
  {
    name: "Buz Koşusu",
    wave: "triangle",
    notes: [
      [392, 0.11], [466, 0.11], [523, 0.11], [587, 0.19],
      [523, 0.11], [466, 0.11], [392, 0.19], [349, 0.11],
      [392, 0.11], [466, 0.11], [587, 0.11], [698, 0.19],
      [622, 0.11], [587, 0.11], [523, 0.24], [0, 0.1]
    ]
  },
  {
    name: "Altın Ritim",
    wave: "triangle",
    notes: [
      [440, 0.12], [523, 0.12], [659, 0.2], [587, 0.12],
      [523, 0.12], [440, 0.12], [392, 0.2], [440, 0.12],
      [523, 0.12], [587, 0.12], [659, 0.2], [784, 0.12],
      [659, 0.12], [587, 0.12], [523, 0.24], [0, 0.1]
    ]
  }
  


];
const BGM_KEY = "element_sort_puzzle_bgm_v1";
const BGM_TRACK_KEY = "element_sort_puzzle_track_v1";
let bgmEnabled = true;
let bgmTrackIdx = 0;
try {
  bgmEnabled = localStorage.getItem(BGM_KEY) !== "0";
  const savedIdx = Number(localStorage.getItem(BGM_TRACK_KEY));
  if (savedIdx >= 0 && savedIdx < bgmTracks.length) bgmTrackIdx = savedIdx;
} catch (err) {
  bgmEnabled = true;
  bgmTrackIdx = 0;
}
let bgmStep = 0;
let bgmTimer = null;

const musicBtn = document.createElement("button");
musicBtn.id = "musicBtn";
musicBtn.className = "pill-btn";
musicBtn.style.cssText = "position:fixed;top:12px;right:12px;z-index:20;";
document.body.appendChild(musicBtn);

const trackBtn = document.createElement("button");
trackBtn.id = "trackBtn";
trackBtn.className = "pill-btn";
trackBtn.style.cssText = "position:fixed;top:44px;right:12px;z-index:20;";
document.body.appendChild(trackBtn);

function updateMusicBtn() {
  musicBtn.textContent = bgmEnabled ? "Müzik: Açık" : "Müzik: Kapalı";
  musicBtn.classList.toggle("active", bgmEnabled && soundEnabled);
  trackBtn.textContent = "Değiştir: " + bgmTracks[bgmTrackIdx].name;
  trackBtn.classList.toggle("active", bgmEnabled && soundEnabled);
}

function stopBgm() {
  if (bgmTimer) {
    clearTimeout(bgmTimer);
    bgmTimer = null;
  }
}

function scheduleBgm() {
  stopBgm();
  if (!bgmEnabled || !soundEnabled || document.hidden) return;
  const track = bgmTracks[bgmTrackIdx];
  const isPirate = track.name === "Korsan Ruhu";
  const note = track.notes[bgmStep];
  const accent = isPirate && bgmStep % 4 === 0;
  bgmStep = (bgmStep + 1) % track.notes.length;
  if (note[0] > 0) {
    const freq = isPirate ? note[0] * 1.5 : note[0];
    const dur = isPirate ? note[1] * 0.68 : note[1] * 0.85;
    const wave = isPirate ? "triangle" : "sine";
    const vol = isPirate ? (accent ? 0.088 : 0.062) : 0.048;
    playTone(freq, dur, wave, vol, 0);
  }
  bgmTimer = setTimeout(scheduleBgm, Math.round(note[1] * 1000) + (isPirate ? 18 : 40));
}


function startBgmIfReady() {
  if (bgmEnabled && soundEnabled && !document.hidden && !bgmTimer) {
    scheduleBgm();
  }
}

musicBtn.addEventListener("click", function () {
  bgmEnabled = !bgmEnabled;
  try {
    localStorage.setItem(BGM_KEY, bgmEnabled ? "1" : "0");
  } catch (err) {}
  updateMusicBtn();
  if (!bgmEnabled) {
    stopBgm();
  } else {
    startBgmIfReady();
  }
});

trackBtn.addEventListener("click", function () {
  bgmTrackIdx = (bgmTrackIdx + 1) % bgmTracks.length;
  bgmStep = 0;
  try {
    localStorage.setItem(BGM_TRACK_KEY, String(bgmTrackIdx));
  } catch (err) {}
  updateMusicBtn();
  if (bgmEnabled && soundEnabled && !document.hidden) {
    scheduleBgm();
  }
});

document.addEventListener("pointerdown", startBgmIfReady, { passive: true });
document.addEventListener("visibilitychange", function () {
  if (document.hidden) {
    stopBgm();
  } else {
    startBgmIfReady();
  }
});

const bgmBaseToggleSound = toggleSound;
toggleSound = function () {
  bgmBaseToggleSound();
  updateMusicBtn();
  if (!soundEnabled) {
    stopBgm();
  } else {
    startBgmIfReady();
  }
};

const RUN_KEY = "element_sort_puzzle_run_v1";

function saveRunProgress() {
  if (levelNumber <= 1 && passedLevels <= 0) return;
  try {
    localStorage.setItem(RUN_KEY, JSON.stringify({
      level: levelNumber,
      passedLevels: passedLevels,
      totalStars: totalStars,
      totalMoves: totalMoves
    }));
  } catch (err) {}
}

function readRunProgress() {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const lvl = Number(data.level) || 0;
    if (lvl <= 1) return null;
    return {
      level: lvl,
      passedLevels: Math.max(0, Number(data.passedLevels) || 0),
      totalStars: Math.max(0, Number(data.totalStars) || 0),
      totalMoves: Math.max(0, Number(data.totalMoves) || 0)
    };
  } catch (err) {
    return null;
  }
}

const continueBtn = document.createElement("button");
continueBtn.id = "continueBtn";
continueBtn.className = "menu-box hidden";
const startBtnEl = document.getElementById("startBtn");
if (startBtnEl && startBtnEl.parentNode) {
  startBtnEl.parentNode.insertBefore(continueBtn, startBtnEl.nextSibling);
}

const howBtn = document.createElement("button");
howBtn.id = "howBtn";
howBtn.className = "menu-box";
howBtn.textContent = "Nasıl Oynanır?";

const howPanel = document.createElement("div");
howPanel.id = "howPanel";
howPanel.className = "how-panel hidden";
howPanel.innerHTML =
  "<p><strong>Amaç:</strong> Aynı renk elementleri tek tüpte topla. Dolan tüp altın kapakla kapanır.</p>" +
  "<p><strong>Konak kuralı:</strong> Farklı rengin üstüne tek katman koyabilirsin; ama o renk tüpte zaten açık halde varsa 1 can gider.</p>" +
  "<p><strong>Buzlu (?) katman:</strong> Üstündeki katmanlar boşalınca açılır veya Anahtar ile hemen açabilirsin.</p>" +
  "<p><strong>Can yenileme:</strong> Mavi Su tüpü tamamlanınca +1 can verir; her 10. bölümde canlar 5 olur.</p>" +
  "<p><strong>Ödül şeridi:</strong> Her bölüm +1 altın, 3★ için +1★, 5'in katlarında +5 altın ve ? duraklarında sürpriz Yedek Can veya Anahtar verir.</p>";

if (startScreen) {
  startScreen.appendChild(howBtn);
  startScreen.appendChild(howPanel);
}

howBtn.addEventListener("click", function () {
  const willShow = howPanel.classList.contains("hidden");
  howPanel.classList.toggle("hidden", !willShow);
  howBtn.textContent = willShow ? "Kapat" : "Nasıl Oynanır?";
});

function updateContinueBtn() {
  const saved = readRunProgress();
  if (!saved) {
    continueBtn.classList.add("hidden");
    return;
  }
  continueBtn.textContent = "Devam Et · Bölüm " + saved.level + " (3 sn)";
  continueBtn.classList.remove("hidden");
}

continueBtn.addEventListener("click", function () {
  const saved = readRunProgress();
  if (!saved || adBusy) return;
  adBusy = true;
  let left = AD_WAIT_SECONDS;
  adCountdown.textContent = String(left);
  show(adScreen);
  const timer = setInterval(function () {
    left -= 1;
    if (left <= 0) {
      clearInterval(timer);
      adBusy = false;
      lives = MAX_LIVES;
      passedLevels = saved.passedLevels;
      totalStars = saved.totalStars;
      totalMoves = saved.totalMoves;
      keyMode = false;
      loadLevel(saved.level);
      show(gameScreen);
    } else {
      adCountdown.textContent = String(left);
    }
  }, 1000);
});

const runBaseLoadLevel = loadLevel;
loadLevel = function (num) {
  runBaseLoadLevel(num);
  saveRunProgress();
};

const runBaseGoToMenu = goToMenu;
goToMenu = function () {
  runBaseGoToMenu();
  howPanel.classList.add("hidden");
  howBtn.textContent = "Nasıl Oynanır?";
  updateContinueBtn();
};

updateContinueBtn();

(function fixTopMusicButtons() {
  const mBtn = document.getElementById("musicBtn");
  const tBtn = document.getElementById("trackBtn");
  if (mBtn) {
    mBtn.style.whiteSpace = "nowrap";
    mBtn.style.minWidth = "108px";
    mBtn.style.padding = "6px 12px";
    mBtn.style.fontSize = "12px";
    mBtn.style.color = "#fef3c7";
    if (!mBtn.textContent.trim()) {
      mBtn.textContent = typeof bgmEnabled !== "undefined" && !bgmEnabled ? "Müzik: Kapalı" : "Müzik: Açık";
    }
  }
  if (tBtn) {
    tBtn.style.whiteSpace = "nowrap";
    tBtn.style.minWidth = "108px";
    tBtn.style.padding = "6px 12px";
    tBtn.style.fontSize = "12px";
    tBtn.style.color = "#fef3c7";
    if (!tBtn.textContent.trim()) {
      const idx = typeof bgmTrackIdx !== "undefined" ? bgmTrackIdx : 0;
      const list = typeof bgmTracks !== "undefined" ? bgmTracks : [];
      tBtn.textContent = list[idx] ? "Değiştir: " + list[idx].name : "Müzik Değiştir";
    }
  }
  if (typeof updateMusicBtn === "function") {
    updateMusicBtn();
  }
})();

bgmTracks.push(
  {
    name: "Katibim",
    wave: "triangle",
    notes: [
      [262, 0.2], [294, 0.14], [311, 0.14], [349, 0.2],
      [392, 0.2], [392, 0.14], [415, 0.14], [392, 0.2],
      [349, 0.14], [311, 0.14], [349, 0.2], [392, 0.14],
      [311, 0.14], [294, 0.14], [262, 0.28], [0, 0.12],
      [392, 0.2], [415, 0.14], [466, 0.14], [523, 0.2],
      [466, 0.14], [415, 0.14], [392, 0.2], [349, 0.14],
      [392, 0.14], [349, 0.14], [311, 0.14], [294, 0.14],
      [262, 0.3], [0, 0.16]
    ]
  },
  {
    name: "Izmirin Kavaklari",
    wave: "triangle",
    notes: [
      [294, 0.24], [330, 0.16], [349, 0.24], [392, 0.2],
      [440, 0.28], [392, 0.16], [349, 0.2], [330, 0.24],
      [349, 0.2], [330, 0.16], [294, 0.28], [262, 0.16],
      [294, 0.34], [0, 0.16]
    ]
  },
  {
    name: "Cokertme",
    wave: "triangle",
    notes: [
      [330, 0.26], [392, 0.22], [440, 0.28], [494, 0.2],
      [440, 0.26], [392, 0.22], [349, 0.22], [330, 0.3],
      [294, 0.22], [330, 0.22], [349, 0.24], [330, 0.2],
      [294, 0.22], [262, 0.36], [0, 0.18]
    ]
  },
  {
    name: "Sari Gelin",
    notes: [
      [330, 0.34], [392, 0.28], [440, 0.42], [392, 0.26],
      [349, 0.34], [330, 0.28], [294, 0.46], [0, 0.18],
      [330, 0.32], [349, 0.26], [392, 0.42], [349, 0.26],
      [330, 0.32], [294, 0.28], [262, 0.5], [0, 0.24]
    ]
  }
);
updateMusicBtn();

const TONE_KEY = "element_sort_puzzle_tone_v1";
const tonePresets = [
  { label: "Yumuşak", bright: 0, lift: false },
  { label: "Dengeli", bright: 12, lift: true },
  { label: "Parlak", bright: 24, lift: true }
];
let toneState = { preset: 0, bright: 0 };
try {
  const savedTone = JSON.parse(localStorage.getItem(TONE_KEY) || "null");
  if (savedTone) {
    toneState.preset = Math.min(2, Math.max(0, Number(savedTone.preset) || 0));
    toneState.bright = Math.min(35, Math.max(0, Number(savedTone.bright) || 0));
  }
} catch (err) {}

function saveToneState() {
  try {
    localStorage.setItem(TONE_KEY, JSON.stringify(toneState));
  } catch (err) {}
}

const toneBtn = document.createElement("button");
toneBtn.id = "toneBtn";
toneBtn.className = "pill-btn";
toneBtn.style.cssText =
  "position:fixed;top:76px;right:12px;z-index:20;white-space:nowrap;" +
  "min-width:108px;padding:6px 12px;font-size:12px;color:#fef3c7;";
document.body.appendChild(toneBtn);

const tonePanel = document.createElement("div");
tonePanel.id = "tonePanel";
tonePanel.className = "hidden";
tonePanel.style.cssText =
  "position:fixed;top:110px;right:12px;z-index:21;width:196px;padding:10px;" +
  "border-radius:12px;background:rgba(15,38,36,0.95);" +
  "border:1px solid rgba(212,175,55,0.5);color:#fef3c7;font-size:12px;" +
  "display:flex;flex-direction:column;gap:8px;text-align:left;";

const tonePresetBtn = document.createElement("button");
tonePresetBtn.className = "pill-btn";
tonePresetBtn.style.cssText = "width:100%;padding:6px 8px;font-size:12px;color:#fef3c7;";

const toneLabel = document.createElement("span");
const toneSlider = document.createElement("input");
toneSlider.type = "range";
toneSlider.min = "0";
toneSlider.max = "35";
toneSlider.value = String(toneState.bright);
toneSlider.style.cssText = "width:100%;accent-color:#d4af37;";

tonePanel.appendChild(tonePresetBtn);
tonePanel.appendChild(toneLabel);
tonePanel.appendChild(toneSlider);
document.body.appendChild(tonePanel);

function updateToneUI() {
  const cur = tonePresets[toneState.preset];
  toneBtn.textContent = "Ton: " + cur.label;
  tonePresetBtn.textContent = "Mod: " + cur.label + " (Değiştir)";
  toneLabel.textContent = "Parlaklık: %" + Math.round((toneState.bright / 35) * 100);
  toneSlider.value = String(toneState.bright);
}

toneBtn.addEventListener("click", function () {
  tonePanel.classList.toggle("hidden");
});

tonePresetBtn.addEventListener("click", function () {
  toneState.preset = (toneState.preset + 1) % tonePresets.length;
  toneState.bright = tonePresets[toneState.preset].bright;
  saveToneState();
  updateToneUI();
});

toneSlider.addEventListener("input", function () {
  toneState.bright = Number(toneSlider.value) || 0;
  toneState.preset = toneState.bright <= 6 ? 0 : toneState.bright <= 18 ? 1 : 2;
  saveToneState();
  updateToneUI();
});


scheduleBgm = function () {
  stopBgm();
  if (!bgmEnabled || !soundEnabled || document.hidden) return;
  const track = bgmTracks[bgmTrackIdx];
  const rhythmic = track.name === "Korsan Ruhu" || track.wave === "triangle";
  const note = track.notes[bgmStep];
  const accent = rhythmic && bgmStep % 4 === 0;
  bgmStep = (bgmStep + 1) % track.notes.length;
  if (note[0] > 0) {
    const preset = tonePresets[toneState.preset];
    const baseFreq = preset.lift && note[0] < 460 ? note[0] * 2 : note[0];
    const dur = rhythmic ? note[1] * 0.72 : note[1] * 0.86;
    const wave = preset.lift || rhythmic ? "triangle" : "sine";
    const vol = rhythmic ? (accent ? 0.078 : 0.056) : 0.048;
    playTone(baseFreq, dur, wave, vol, 0);
    if (toneState.bright > 0) {
      playTone(baseFreq * 2, dur * 0.45, "sawtooth", vol * (toneState.bright / 100), 0);
    }
  }
  bgmTimer = setTimeout(scheduleBgm, Math.round(note[1] * 1000) + (rhythmic ? 16 : 36));
};

updateToneUI();

const DAILY_KEY = "element_sort_puzzle_daily_v1";

function getTodayStamp() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
}

function getYesterdayStamp() {
  const prev = new Date();
  prev.setDate(prev.getDate() - 1);
  const y = prev.getFullYear();
  const m = String(prev.getMonth() + 1).padStart(2, "0");
  const d = String(prev.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
}

function readDailyState() {
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    if (!raw) return { lastDate: "", streak: 0 };
    const parsed = JSON.parse(raw);
    return {
      lastDate: typeof parsed.lastDate === "string" ? parsed.lastDate : "",
      streak: Math.max(0, Number(parsed.streak) || 0)
    };
  } catch (err) {
    return { lastDate: "", streak: 0 };
  }
}

function saveDailyState(state) {
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify(state));
  } catch (err) {}
}

const dailyBtn = document.createElement("button");
dailyBtn.id = "dailyBtn";
dailyBtn.className = "menu-box";
if (startScreen && howBtn) {
  startScreen.insertBefore(dailyBtn, howBtn);
} else if (startScreen) {
  startScreen.appendChild(dailyBtn);
}

function updateDailyBtn() {
  const state = readDailyState();
  const today = getTodayStamp();
  if (state.lastDate === today) {
    dailyBtn.textContent = "Günlük Ödül Alındı (" + state.streak + "/7)";
    return;
  }
  const nextDay = state.lastDate === getYesterdayStamp() ? (state.streak % 7) + 1 : 1;
  dailyBtn.textContent =
    nextDay === 7
      ? "Günlük Ödül · 7. Gün (+1 Anahtar, +1 Yedek Can)"
      : "Günlük Ödül · " + nextDay + ". Gün (+10 Altın)";
}

dailyBtn.addEventListener("click", function () {
  const state = readDailyState();
  const today = getTodayStamp();
  if (state.lastDate === today) return;
  const nextDay = state.lastDate === getYesterdayStamp() ? (state.streak % 7) + 1 : 1;
  saveDailyState({ lastDate: today, streak: nextDay });
  if (nextDay === 7) {
    keys += 1;
    extraHearts += 1;
  } else {
    coins += 10;
  }
  saveWallet();
  updateWalletUI();
  updateDailyBtn();
});

const dailyBaseGoToMenu = goToMenu;
goToMenu = function () {
  dailyBaseGoToMenu();
  updateDailyBtn();
};

updateDailyBtn();

function getAutoAdChance(num) {
  if (num < 6 || (num - 6) % 5 !== 0) return 0;
  if (num === 6) return 0.35;
  if (num === 11) return 0.65;
  return 1;
}

const nextBtnEl = document.getElementById("nextBtn");
if (nextBtnEl) {
  nextBtnEl.addEventListener(
    "click",
    function (ev) {
      const chance = cleared ? getAutoAdChance(levelNumber) : 0;
      const shouldShowAutoAd =
        chance > 0 && (chance >= 1 || Math.random() < chance);
      if (!shouldShowAutoAd || adBusy) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      adBusy = true;
      let left = AD_WAIT_SECONDS;
      adCountdown.textContent = String(left);
      show(adScreen);
      const timer = setInterval(function () {
        left -= 1;
        if (left <= 0) {
          clearInterval(timer);
          adBusy = false;
          const gotBonus = lives < MAX_LIVES;
          if (gotBonus) lives += 1;
          nextLevel();
          if (gotBonus) {
            noteEl.textContent = "Reklam bonusu: +1 can";
          }
          show(gameScreen);
          render();
        } else {
          adCountdown.textContent = String(left);
        }
      }, 1000);
    },
    true
  );
}
