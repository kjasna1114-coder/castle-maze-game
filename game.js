import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// ==========================================
// 1. Firebase 設定區（填妥金鑰即可多人即時同步大廳、留言板與 Emoji 表情）
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyASHWCOZcUM8jtM2I7WdcvoRmveadk1aqI",
  authDomain: "castle-maze-game.firebaseapp.com",
  databaseURL: "https://castle-maze-game-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "castle-maze-game",
  storageBucket: "castle-maze-game.firebasestorage.app",
  messagingSenderId: "435318567208",
  appId: "1:435318567208:web:f5e366a72209e3234fa01d"
};

let useCloud = false;
let db = null;
let refFn, setFn, pushFn, onValueFn, updateFn, onDisconnectFn;
const myClientId = "user-" + Math.random().toString(36).slice(2, 9);

async function initFirebaseIfConfigured() {
  const hint = document.getElementById("connectionHint");
  if (firebaseConfig.apiKey && firebaseConfig.databaseURL) {
    try {
      const appMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
      const dbMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js");
      const app = appMod.initializeApp(firebaseConfig);
      db = dbMod.getDatabase(app);
      refFn = dbMod.ref;
      setFn = dbMod.set;
      pushFn = dbMod.push;
      onValueFn = dbMod.onValue;
      updateFn = dbMod.update;
      onDisconnectFn = dbMod.onDisconnect;
      useCloud = true;
      if (hint) {
        hint.textContent = "🟢 已連接 Firebase 全服即時同步（大廳留言板／表情／玩家）";
        hint.style.color = "#34d399";
      }
      return;
    } catch (e) {
      console.warn("Firebase 初始化失敗，切換為本機模式", e);
    }
  }
  if (hint) {
    hint.textContent = "🟡 本機模式（填入 firebaseConfig 即啟用全服即時同步）";
    hint.style.color = "#facc15";
  }
}

// ==========================================
// 2. 精緻 Q 版英雄設定
// ==========================================
const ROLES = [
  {
    id: 0,
    name: "翼械星使・艾莉婭",
    shortName: "艾莉婭",
    gender: "female",
    faction: "星穹翼衛",
    archetype: "chibiWingMage",
    weaponType: "astrolabeStaff",
    hairColor: "#ffb3d9",
    hairHex: 0xffb3d9,
    hairShadow: "#ec4899",
    eyeColor: "#e11d48",
    outfitMain: "#ffffff",
    outfitHex: 0xf8fafc,
    skirtHex: 0xc4b5fd,
    scarfHex: 0xf472b6,
    armorHex: 0xfacc15,
    accentHex: 0xf472b6,
    outfitTrim: "#f472b6",
    hairStyle: "twintails",
    lanternRange: 26,
    lanternIntensity: 3.1,
    speed: 6.8,
    senseRadius: 6.5,
    shieldMax: 0,
    ult: {
      name: "翼光星域展開",
      radius: 7.5,
      damage: 2,
      cooldown: 6.5,
      healHp: 0,
      color: 0xf472b6
    }
  },
  {
    id: 1,
    name: "太陽祭司・阿波羅",
    shortName: "阿波羅",
    gender: "male",
    faction: "太陽神殿",
    archetype: "chibiSunPriest",
    weaponType: "sunSpear",
    hairColor: "#fde047",
    hairHex: 0xfde047,
    hairShadow: "#d97706",
    eyeColor: "#ef4444",
    outfitMain: "#991b1b",
    outfitHex: 0x991b1b,
    skirtHex: 0x450a0a,
    scarfHex: 0xfef08a,
    armorHex: 0xf59e0b,
    accentHex: 0xf97316,
    outfitTrim: "#facc15",
    hairStyle: "spiky",
    lanternRange: 18,
    lanternIntensity: 2.4,
    speed: 8.0,
    senseRadius: 4.8,
    shieldMax: 0,
    ult: {
      name: "烈陽耀斑衝擊",
      radius: 6.8,
      damage: 3,
      cooldown: 6.0,
      healHp: 0,
      color: 0xf97316
    }
  },
  {
    id: 2,
    name: "符文獵人・芙蕾雅",
    shortName: "芙蕾雅",
    gender: "female",
    faction: "北歐符文",
    archetype: "chibiRuneHunter",
    weaponType: "runeBow",
    hairColor: "#e9d5ff",
    hairHex: 0xe9d5ff,
    hairShadow: "#9333ea",
    eyeColor: "#a855f7",
    outfitMain: "#4c1d95",
    outfitHex: 0x4c1d95,
    skirtHex: 0x3b0764,
    scarfHex: 0xf3e8ff,
    armorHex: 0xc084fc,
    accentHex: 0xe879f9,
    outfitTrim: "#e9d5ff",
    hairStyle: "long",
    lanternRange: 18,
    lanternIntensity: 2.4,
    speed: 6.4,
    senseRadius: 8.8,
    shieldMax: 0,
    ult: {
      name: "月光箭雨結界",
      radius: 8.0,
      damage: 2,
      cooldown: 6.5,
      healHp: 0,
      color: 0xe879f9
    }
  },
  {
    id: 3,
    name: "時空醫者・海倫娜",
    shortName: "海倫娜",
    gender: "female",
    faction: "地中海神話",
    archetype: "chibiChronoHealer",
    weaponType: "hourglassScepter",
    hairColor: "#a7f3d0",
    hairHex: 0xa7f3d0,
    hairShadow: "#059669",
    eyeColor: "#10b981",
    outfitMain: "#065f46",
    outfitHex: 0x065f46,
    skirtHex: 0x064e3b,
    scarfHex: 0xfef08a,
    armorHex: 0x34d399,
    accentHex: 0x2dd4bf,
    outfitTrim: "#fef08a",
    hairStyle: "twintails",
    lanternRange: 18,
    lanternIntensity: 2.4,
    speed: 6.4,
    senseRadius: 4.8,
    shieldMax: 1,
    ult: {
      name: "時之聖泉淨化波",
      radius: 7.2,
      damage: 2,
      cooldown: 7.0,
      healHp: 1,
      color: 0x34d399
    }
  }
];

function drawAnimePortrait(canvas, role) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w / 2, h * 0.58);
  ctx.scale(1.14, 1.14);

  ctx.fillStyle = role.hairShadow;
  if (role.hairStyle === "long") {
    ctx.beginPath();
    ctx.arc(0, -12, 30, 0, Math.PI * 2);
    ctx.fill();
  } else if (role.hairStyle === "twintails") {
    ctx.beginPath();
    ctx.arc(-29, -6, 13, 0, Math.PI * 2);
    ctx.arc(29, -6, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = role.outfitMain;
  if (role.gender === "male") {
    ctx.beginPath();
    ctx.roundRect(-21, 12, 42, 32, 8);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-15, 12);
    ctx.lineTo(-26, 44);
    ctx.lineTo(26, 44);
    ctx.lineTo(15, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = role.outfitTrim;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = "#ffedd5";
  ctx.beginPath();
  ctx.arc(0, -12, 24, 0, Math.PI * 2);
  ctx.fill();

  [-9, 9].forEach((ex) => {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(ex, -10, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = role.eyeColor;
    ctx.beginPath();
    ctx.arc(ex, -9.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(ex, -9.5, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(ex - 1.6, -11.6, 1.6, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = role.hairColor;
  ctx.beginPath();
  ctx.arc(0, -14, 25.5, Math.PI * 0.92, Math.PI * 2.08);
  if (role.hairStyle === "spiky") {
    ctx.lineTo(24, -24);
    ctx.lineTo(14, -36);
    ctx.lineTo(4, -25);
    ctx.lineTo(-4, -37);
    ctx.lineTo(-15, -25);
    ctx.lineTo(-24, -22);
  } else {
    ctx.lineTo(24, -8);
    ctx.lineTo(14, -15);
    ctx.lineTo(6, -7);
    ctx.lineTo(0, -15);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-15, -15);
    ctx.lineTo(-24, -8);
  }
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

ROLES.forEach((r) => {
  const c = document.getElementById(`portrait-${r.id}`);
  if (c) drawAnimePortrait(c, r);
});

// ==========================================
// 3. 三大世界地圖設定與全服留言資料
// ==========================================
const TILE_SIZE = 5.4;

const MAPS = [
  {
    id: 0,
    name: "🎄 聖誕星夜奇蹟廣場",
    badge: "CHRISTMAS WONDERLAND",
    bgColor: 0x091526,
    fogDensity: 0.021,
    floorColor: 0xdbeafe,
    decorType: "christmas",
    monsterName: "雪怪",
    relics: [
      { kind: "star", name: "🌟 伯利恆星辰樹頂星", r: 1, c: 13, color: 0xfacc15 },
      { kind: "bell", name: "🔔 黃金聖誕雪橇鈴鐺", r: 13, c: 1, color: 0xf43f5e },
      { kind: "box", name: "🎁 北極星時空音樂盒", r: 7, c: 7, color: 0x38bdf8 }
    ],
    trapsInfo: {
      2: { title: "深雪陷落冰窟", desc: "踩進隱藏的深雪冰窟，扣除 1 格生命值！" },
      3: { title: "鏡面黑冰打滑區", desc: "踩中透明黑冰，腳底一滑失控向前衝刺！" }
    },
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,0,1,0,0,0,5,0,1,0,0,0,1],
      [1,0,1,0,1,0,1,1,1,0,1,0,1,0,1],
      [1,0,1,0,0,0,0,3,1,0,0,0,1,0,1],
      [1,0,1,1,1,1,1,0,1,1,1,0,1,6,1],
      [1,0,0,5,0,0,1,0,0,0,1,0,0,0,1],
      [1,1,1,1,1,0,1,1,1,0,1,1,1,0,1],
      [1,7,0,0,1,0,0,0,1,0,5,0,1,0,1],
      [1,0,1,0,1,1,1,0,1,1,1,0,1,0,1],
      [1,0,1,0,0,2,1,0,0,0,0,0,1,0,1],
      [1,0,1,1,1,0,1,1,1,1,1,0,1,0,1],
      [1,0,0,5,1,0,0,0,6,0,1,0,0,0,1],
      [1,1,1,0,1,1,1,1,1,0,1,0,1,1,1],
      [1,0,0,0,0,0,2,0,0,0,1,0,0,9,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ]
  },
  {
    id: 1,
    name: "🥂 幻影午夜宴會廳",
    badge: "MIDNIGHT BANQUET HALL",
    bgColor: 0x1b1209,
    fogDensity: 0.02,
    floorColor: 0x332212,
    decorType: "banquet",
    monsterName: "猩紅禁衛",
    relics: [
      { kind: "goblet", name: "🍷 聖杯水晶高腳杯", r: 1, c: 13, color: 0xf43f5e },
      { kind: "crown", name: "👑 黃金桂冠徽章", r: 11, c: 1, color: 0xfacc15 },
      { kind: "box", name: "🎻 永夜宮廷八音盒", r: 7, c: 9, color: 0x38bdf8 }
    ],
    trapsInfo: {
      2: { title: "猩紅毒酒噴泉", desc: "噴泉湧出劇毒紅酒，扣除 1 格生命值！" },
      3: { title: "香檳油漬打滑區", desc: "踩中滑溜香檳，腳底一滑失控向前衝刺！" }
    },
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,3,0,0,1,0,0,5,0,0,0,0,1],
      [1,0,1,1,1,0,1,0,1,1,1,1,1,0,1],
      [1,0,0,0,1,0,0,0,1,0,0,6,0,0,1],
      [1,1,1,0,1,1,1,0,1,0,1,1,1,1,1],
      [1,0,5,0,0,0,1,0,0,0,1,0,0,3,1],
      [1,0,1,1,1,0,1,1,1,0,1,0,1,0,1],
      [1,0,1,2,0,0,0,0,1,0,0,0,1,7,1],
      [1,0,1,1,1,1,1,0,1,1,1,5,1,0,1],
      [1,0,0,0,0,0,1,0,0,0,0,0,1,0,1],
      [1,1,1,1,1,0,1,1,1,1,1,0,1,0,1],
      [1,0,0,0,1,0,0,0,6,0,1,0,5,0,1],
      [1,0,1,0,1,1,1,0,1,0,1,1,1,0,1],
      [1,0,1,0,0,2,0,0,1,0,0,0,0,9,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ]
  },
  {
    id: 2,
    name: "🏥 廢棄時空病院",
    badge: "ABANDONED HOSPITAL",
    bgColor: 0x061a21,
    fogDensity: 0.022,
    floorColor: 0x163842,
    decorType: "hospital",
    monsterName: "變異實驗體",
    relics: [
      { kind: "syringe", name: "💉 永生血清注射器", r: 3, c: 13, color: 0x34d399 },
      { kind: "monitor", name: "📟 量子心電記錄儀", r: 13, c: 3, color: 0x38bdf8 },
      { kind: "key", name: "🔑 院長室加密主鑰", r: 5, c: 7, color: 0xf43f5e }
    ],
    trapsInfo: {
      2: { title: "高壓漏電積水灘", desc: "強大電流擊穿防護，扣除 1 格生命值！" },
      3: { title: "試管滑油洩漏區", desc: "踩中滑溜試劑，腳底一滑失控向前衝刺！" }
    },
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,0,0,2,1,0,0,5,0,0,0,0,1],
      [1,0,1,1,1,0,1,0,1,1,1,1,1,0,1],
      [1,0,1,0,0,0,0,0,1,0,0,6,0,0,1],
      [1,0,1,0,1,1,1,1,1,0,1,1,1,1,1],
      [1,0,5,0,1,0,0,0,0,0,1,0,0,7,1],
      [1,1,1,0,1,0,1,1,1,0,1,0,1,0,1],
      [1,0,0,0,0,0,1,0,5,0,0,0,1,0,1],
      [1,0,1,1,1,1,1,1,1,1,1,0,1,0,1],
      [1,0,0,2,0,0,0,0,0,0,1,0,5,0,1],
      [1,1,1,1,1,0,1,1,1,0,1,1,1,0,1],
      [1,0,0,0,1,0,0,0,1,0,0,6,0,0,1],
      [1,0,1,0,1,1,1,0,1,1,1,1,1,0,1],
      [1,0,1,0,0,0,3,0,0,5,0,0,0,9,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ]
  }
];

let messages = [
  {
    id: "init-lobby-1",
    mapId: -1,
    author: "皇家引導官·艾莉絲",
    faction: "星穹聖殿",
    text: "歡迎來到星穹皇家大廳！靠近留言板按 E 即可直接在木板上發佈全服訊息！",
    x: 7.5,
    z: 4.5,
    resonates: 28,
    isWarn: false
  },
  {
    id: "init-lobby-2",
    mapId: -1,
    author: "守夜人·凱文",
    faction: "星穹翼衛",
    text: "⚠️ 警告：東南角 B1 地下通道盡頭是【三層樓詛咒老宅】，每層找齊全部物品才開放往下！",
    x: 48,
    z: 18.5,
    resonates: 35,
    isWarn: true
  },
  {
    id: "init-0",
    mapId: 0,
    author: "聖誕旅人·Noel",
    faction: "星穹翼衛",
    text: "雪夜迷宮由高大聖誕樹圍成！雪地走道暢通，靠近特定聖誕樹按 E 可進補血房間，也有傳送到目標物的隱藏門。",
    x: -12,
    z: -31,
    resonates: 11,
    isWarn: true
  },
  {
    id: "init-1",
    mapId: 1,
    author: "夜宴旅人·Elena",
    faction: "太陽神殿",
    text: "宴會廳擺設與畫作都在牆邊與走道兩側，中央動線寬敞！猩紅禁衛會衝撞旅人，留意隱藏補血室。",
    x: -22,
    z: -31,
    resonates: 14,
    isWarn: true
  },
  {
    id: "init-2",
    mapId: 2,
    author: "代號07·Dr.Lin",
    faction: "地中海神話",
    text: "病院隔簾與醫療設備靠邊擺放，走道視線清楚！按 T 鍵可隨時開啟手電筒照明，別忘了找隱藏急救室。",
    x: 8,
    z: -31,
    resonates: 16,
    isWarn: true
  }
];

// ==========================================
// 4. Three.js 畫布、鏡頭與 Web Audio 音效引擎
// ==========================================
const container = document.getElementById("canvasContainer");
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 340);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minPolarAngle = Math.PI / 2.45;
controls.maxPolarAngle = Math.PI / 2.02;
controls.minDistance = 3.8;
controls.maxDistance = 6.5;

const ambientLight = new THREE.AmbientLight(0xdbeafe, 1.08);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.28);
dirLight.position.set(22, 46, 22);
dirLight.castShadow = true;
scene.add(dirLight);

const worldGroup = new THREE.Group();
scene.add(worldGroup);

const stoneGroup = new THREE.Group();
scene.add(stoneGroup);

const vfxGroup = new THREE.Group();
scene.add(vfxGroup);

const remotePlayersGroup = new THREE.Group();
scene.add(remotePlayersGroup);

let audioCtx = null;
let heartbeatTimer = 0;

function ensureAudioCtx() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}
window.addEventListener("pointerdown", ensureAudioCtx, { once: false });
window.addEventListener("keydown", ensureAudioCtx, { once: false });

function playHeartbeatSound(intensity = 0.6) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [0, 0.16].forEach((offset, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(idx === 0 ? 68 : 56, now + offset);
    osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.12);
    const peak = Math.min(0.35, (idx === 0 ? 0.28 : 0.18) * intensity);
    gain.gain.setValueAtTime(0.001, now + offset);
    gain.gain.linearRampToValueAtTime(peak, now + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.14);
  });
}

function playScareSound() {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 622, 830].forEach((freq) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.linearRampToValueAtTime(freq * 1.25, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.55);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);
  });
}

function playStunChimeSound() {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(980, now + 0.18);
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.22);
}

function playPickupSound(isBattery = false) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = isBattery ? [440, 660, 880] : [587.33, 880, 1174.66];
  notes.forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, now + i * 0.06);
    gain.gain.setValueAtTime(0.12, now + i * 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.06);
    osc.stop(now + i * 0.06 + 0.2);
  });
}

// ==========================================
// 5. Q 版英雄建構器、頭頂 Emoji 氣泡與全地圖手電筒
// ==========================================
function createNameplateSprite(text, colorCss = "#facc15", hp = 3, maxHp = 3) {
  const c = document.createElement("canvas");
  c.width = 400;
  c.height = 88;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);

  ctx.fillStyle = "rgba(9, 13, 22, 0.84)";
  ctx.beginPath();
  ctx.roundRect(12, 8, 376, 44, 22);
  ctx.fill();
  ctx.strokeStyle = colorCss;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px 'Noto Sans TC', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 200, 31);

  if (maxHp > 0) {
    const barW = 160;
    const barH = 12;
    const bx = (400 - barW) / 2;
    const by = 60;
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, barH, 6);
    ctx.fill();

    const ratio = Math.max(0, Math.min(1, hp / maxHp));
    ctx.fillStyle = ratio > 0.5 ? "#f43f5e" : ratio > 0.25 ? "#f59e0b" : "#ef4444";
    ctx.beginPath();
    ctx.roundRect(bx + 2, by + 2, (barW - 4) * ratio, barH - 4, 4);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.45, 0.56, 1);
  sprite.position.y = 2.42;
  return sprite;
}

function createEmojiBubbleSprite(emojiChar) {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 160;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 160, 160);

  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.beginPath();
  ctx.arc(80, 74, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.moveTo(68, 126);
  ctx.lineTo(80, 146);
  ctx.lineTo(92, 126);
  ctx.closePath();
  ctx.fill();

  ctx.font = "66px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emojiChar, 80, 78);

  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.15, 1.15, 1);
  sprite.position.y = 3.25;
  return sprite;
}

function buildWeaponMesh(weaponType, goldMat, accentMat) {
  const wGroup = new THREE.Group();
  let spinPart = null;

  if (weaponType === "astrolabeStaff") {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.55, 12), goldMat);
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 10, 24), goldMat);
    outerRing.position.y = 0.82;
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.015, 8, 20), accentMat);
    innerRing.position.y = 0.82;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), accentMat);
    core.position.y = 0.82;
    wGroup.add(shaft, outerRing, innerRing, core);
    spinPart = innerRing;
  } else if (weaponType === "sunSpear") {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 1.68, 12), goldMat);
    const sunGuard = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 8, 20), accentMat);
    sunGuard.position.y = 0.72;
    const bladeMain = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.44, 4), accentMat);
    bladeMain.position.y = 0.99;
    const sideWingL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 4), goldMat);
    sideWingL.position.set(-0.08, 0.82, 0);
    sideWingL.rotation.z = 0.35;
    const sideWingR = sideWingL.clone();
    sideWingR.position.x = 0.08;
    sideWingR.rotation.z = -0.35;
    wGroup.add(shaft, sunGuard, bladeMain, sideWingL, sideWingR);
    spinPart = sunGuard;
  } else if (weaponType === "runeBow") {
    const bowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.62, -0.18),
      new THREE.Vector3(0, -0.3, 0.12),
      new THREE.Vector3(0, 0, 0.2),
      new THREE.Vector3(0, 0.3, 0.12),
      new THREE.Vector3(0, 0.62, -0.18)
    ]);
    const bowLimbs = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 20, 0.025, 8, false), goldMat);
    const stringMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 1.24, 6),
      new THREE.MeshBasicMaterial({ color: 0xf3e8ff })
    );
    stringMesh.position.z = -0.18;
    const runeCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), accentMat);
    runeCrystal.position.set(0, 0, 0.22);
    wGroup.add(bowLimbs, stringMesh, runeCrystal);
    spinPart = runeCrystal;
  } else {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.48, 12), goldMat);
    const topCone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.14, 14), accentMat);
    topCone.rotation.x = Math.PI;
    topCone.position.y = 0.82;
    const botCone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.14, 14), accentMat);
    botCone.position.y = 0.68;
    const frameRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 24), goldMat);
    frameRing.position.y = 0.75;
    wGroup.add(shaft, topCone, botCone, frameRing);
    spinPart = frameRing;
  }

  return { wGroup, spinPart };
}

function createAnimeCharacterRig(role, labelText = "", labelColor = "#facc15") {
  const root = new THREE.Group();
  const modelRoot = new THREE.Group();
  root.add(modelRoot);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe6d8, roughness: 0.48 });
  const outfitMat = new THREE.MeshStandardMaterial({ color: role.outfitHex, roughness: 0.35 });
  const skirtMat = new THREE.MeshStandardMaterial({ color: role.skirtHex, roughness: 0.42, side: THREE.DoubleSide });
  const hairMat = new THREE.MeshStandardMaterial({ color: role.hairHex, roughness: 0.28, metalness: 0.14 });
  const hairDarkMat = new THREE.MeshStandardMaterial({ color: role.hairShadow, roughness: 0.38 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: role.scarfHex, roughness: 0.4, side: THREE.DoubleSide });
  const goldMat = new THREE.MeshStandardMaterial({ color: role.armorHex, metalness: 0.82, roughness: 0.18 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: role.accentHex,
    emissive: role.accentHex,
    emissiveIntensity: 1.0,
    metalness: 0.5,
    roughness: 0.22
  });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32 });

  const headGroup = new THREE.Group();
  headGroup.position.y = 1.4;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.325, 28, 28), skinMat);
  head.scale.set(1.06, 0.98, 1.02);
  headGroup.add(head);

  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyePupilMat = new THREE.MeshBasicMaterial({ color: role.eyeColor });
  const eyeSparkleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.5 });

  [-0.12, 0.12].forEach((ex) => {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 14), eyeWhiteMat);
    ew.scale.set(1.0, 1.28, 0.45);
    ew.position.set(ex, -0.015, 0.285);

    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), eyePupilMat);
    ep.scale.set(1.0, 1.28, 0.5);
    ep.position.set(ex, -0.015, 0.305);

    const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeSparkleMat);
    sparkle.position.set(ex - 0.018, 0.015, 0.325);

    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.055, 12), blushMat);
    blush.position.set(ex * 1.38, -0.095, 0.29);

    headGroup.add(ew, ep, sparkle, blush);
  });

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 26, 26, 0, Math.PI * 2, 0, Math.PI * 0.68),
    hairMat
  );
  hairCap.rotation.x = -0.22;
  headGroup.add(hairCap);

  [-0.24, 0.24].forEach((sx) => {
    const sideLock = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.34, 10), hairMat);
    sideLock.position.set(sx, -0.06, 0.18);
    sideLock.rotation.z = sx > 0 ? -0.15 : 0.15;
    headGroup.add(sideLock);
  });

  const leftHairPart = new THREE.Group();
  leftHairPart.position.set(-0.34, 0.04, -0.04);
  const rightHairPart = new THREE.Group();
  rightHairPart.position.set(0.34, 0.04, -0.04);

  if (role.gender === "male") {
    for (let s = -2; s <= 2; s++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.25, 6), hairMat);
      spike.position.set(s * 0.11, 0.34, 0.02);
      spike.rotation.z = -s * 0.16;
      headGroup.add(spike);
    }
    const sunCrown = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.024, 10, 24), goldMat);
    sunCrown.position.set(0, 0.26, 0.02);
    sunCrown.rotation.x = Math.PI * 0.42;
    headGroup.add(sunCrown);
  } else if (role.hairStyle === "twintails") {
    const tieL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), goldMat);
    const tailL = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.58, 14), hairDarkMat);
    tailL.position.set(-0.08, -0.22, -0.04);
    tailL.rotation.z = 0.36;
    leftHairPart.add(tieL, tailL);

    const tieR = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), goldMat);
    const tailR = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.58, 14), hairDarkMat);
    tailR.position.set(0.08, -0.22, -0.04);
    tailR.rotation.z = -0.36;
    rightHairPart.add(tieR, tailR);

    if (role.archetype === "chibiWingMage") {
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.05), outfitMat);
      wingL.position.set(-0.24, 0.14, -0.06);
      wingL.rotation.z = 0.3;
      const wingR = wingL.clone();
      wingR.position.set(0.24, 0.14, -0.06);
      wingR.rotation.z = -0.3;
      leftHairPart.add(wingL);
      rightHairPart.add(wingR);
    } else {
      const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 24), goldMat);
      tiara.position.set(0, 0.25, 0.06);
      tiara.rotation.x = Math.PI * 0.35;
      headGroup.add(tiara);
    }
  } else {
    const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.34, 0.62, 18), hairDarkMat);
    backHair.position.set(0, -0.22, -0.14);
    headGroup.add(backHair);

    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 24), accentMat);
    circlet.position.set(0, 0.08, 0.02);
    circlet.rotation.x = Math.PI * 0.35;
    headGroup.add(circlet);
  }

  headGroup.add(leftHairPart, rightHairPart);
  modelRoot.add(headGroup);

  const torsoRadiusTop = role.gender === "male" ? 0.22 : 0.175;
  const torsoRadiusBot = role.gender === "male" ? 0.19 : 0.165;
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoRadiusTop, torsoRadiusBot, 0.44, 18),
    outfitMat
  );
  torso.position.y = 0.85;
  modelRoot.add(torso);

  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), accentMat);
  chestGem.position.set(0, 0.96, torsoRadiusTop + 0.02);
  modelRoot.add(chestGem);

  if (role.gender === "female") {
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.33, 20, 1, true), skirtMat);
    skirt.position.y = 0.56;
    const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.016, 8, 24), goldMat);
    skirtTrim.rotation.x = Math.PI / 2;
    skirtTrim.position.y = 0.4;
    modelRoot.add(skirt, skirtTrim);
  } else {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.095, 0.35), goldMat);
    belt.position.y = 0.64;
    const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), goldMat);
    shoulderL.position.set(-0.24, 1.04, 0);
    const shoulderR = shoulderL.clone();
    shoulderR.position.x = 0.24;
    modelRoot.add(belt, shoulderL, shoulderR);
  }

  const backHalo = new THREE.Group();
  backHalo.position.set(0, 1.06, -0.22);
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.02, 10, 28), goldMat);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.015, 8, 20), accentMat);
  backHalo.add(outerRing, innerRing);
  modelRoot.add(backHalo);

  const armOffsetX = role.gender === "male" ? 0.27 : 0.22;
  const leftArm = new THREE.Group();
  leftArm.position.set(-armOffsetX, 0.99, 0);
  const lArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 8, 12), skinMat);
  lArmMesh.position.y = -0.14;
  leftArm.add(lArmMesh);

  const rightArm = new THREE.Group();
  rightArm.position.set(armOffsetX, 0.99, 0);
  const rArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 8, 12), skinMat);
  rArmMesh.position.y = -0.14;
  rightArm.add(rArmMesh);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.28, 0.06);
  leftArm.add(weaponMount);
  const builtW = buildWeaponMesh(role.weaponType, goldMat, accentMat);
  weaponMount.add(builtW.wGroup);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.1, 0.44, 0);
  const lLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 8, 12), bootMat);
  lLegMesh.position.y = -0.2;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.1, 0.44, 0);
  const rLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 8, 12), bootMat);
  rLegMesh.position.y = -0.2;
  rightLeg.add(rLegMesh);

  const scarfPivot = new THREE.Group();
  scarfPivot.position.set(0, 1.03, -0.14);
  const capeMesh = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.44, 14, 1, true), scarfMat);
  capeMesh.position.set(0, -0.18, -0.04);
  scarfPivot.add(capeMesh);

  modelRoot.add(leftArm, rightArm, leftLeg, rightLeg, scarfPivot);

  let nameplate = null;
  if (labelText) {
    nameplate = createNameplateSprite(labelText, labelColor, 0, 0);
    root.add(nameplate);
  }

  return {
    root,
    modelRoot,
    headGroup,
    leftHairPart,
    rightHairPart,
    backHalo,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    scarfPivot,
    nameplate,
    getWeaponSpin: () => builtW.spinPart
  };
}

let attackAnimTimer = 0;

function animateCharacterLimbs(rig, isMoving, isRunning, elapsed) {
  if (rig.backHalo) {
    rig.backHalo.children[1].rotation.z = elapsed * 1.4;
    rig.backHalo.position.y = 1.06 + Math.sin(elapsed * 2.6) * 0.03;
  }
  const wSpin = rig.getWeaponSpin ? rig.getWeaponSpin() : null;
  if (wSpin) wSpin.rotation.y = elapsed * 2.8;

  if (rig.leftHairPart && rig.rightHairPart) {
    const hairSwing = Math.sin(elapsed * (isMoving ? 9.5 : 2.6)) * (isMoving ? 0.16 : 0.05);
    rig.leftHairPart.rotation.z = hairSwing;
    rig.rightHairPart.rotation.z = -hairSwing;
  }

  if (rig.headGroup) {
    rig.headGroup.rotation.z = isMoving ? Math.sin(elapsed * 8.5) * 0.05 : Math.sin(elapsed * 2.2) * 0.02;
  }

  if (attackAnimTimer > 0) {
    const swingProgress = 1 - attackAnimTimer / 0.32;
    rig.leftArm.rotation.x = -1.8 + Math.sin(swingProgress * Math.PI) * 2.3;
    rig.leftArm.rotation.z = -0.4 + swingProgress * 0.8;
    rig.modelRoot.rotation.y = Math.sin(swingProgress * Math.PI) * 0.45;
    return;
  } else {
    rig.leftArm.rotation.z = 0;
    rig.modelRoot.rotation.y = 0;
  }

  if (isMoving) {
    const freq = isRunning ? 14 : 8.5;
    const amp = isRunning ? 0.78 : 0.44;
    const swing = Math.sin(elapsed * freq) * amp;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.42 - 0.15;
    rig.rightArm.rotation.x = swing * 0.75;
    rig.modelRoot.rotation.x = isRunning ? 0.14 : 0.04;
    rig.modelRoot.position.y = Math.abs(Math.sin(elapsed * freq)) * (isRunning ? 0.09 : 0.04);
    rig.scarfPivot.rotation.x = (isRunning ? 0.55 : 0.25) + Math.sin(elapsed * 12) * 0.1;
  } else {
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
    rig.leftArm.rotation.x = -0.18 + Math.sin(elapsed * 2.2) * 0.03;
    rig.rightArm.rotation.x = -Math.sin(elapsed * 2) * 0.04;
    rig.modelRoot.rotation.x = 0;
    rig.modelRoot.position.y = Math.sin(elapsed * 2.4) * 0.018;
    rig.scarfPivot.rotation.x = 0.06 + Math.sin(elapsed * 3) * 0.03;
  }
}

let selectedRoleIdx = 0;
let playerRig = createAnimeCharacterRig(ROLES[0]);
let playerGroup = playerRig.root;
let myNameplate = null;
let myEmojiSprite = null;
let myActiveEmoji = "";
let myEmojiExpireAt = 0;

function triggerMyEmoji(emojiChar) {
  if (!gameStarted || !emojiChar) return;
  myActiveEmoji = emojiChar;
  myEmojiExpireAt = Date.now() + 3500;
  if (myEmojiSprite) playerGroup.remove(myEmojiSprite);
  myEmojiSprite = createEmojiBubbleSprite(emojiChar);
  playerGroup.add(myEmojiSprite);
  playPickupSound(true);
  syncMyPresence();
}

const lanternLight = new THREE.PointLight(0xfef08a, 2.8, 22);
lanternLight.position.set(0.32, 1.55, 0.45);
playerGroup.add(lanternLight);

const flashlight = new THREE.SpotLight(0xfffbeb, 7.2, 24, Math.PI / 5.2, 0.42, 1.15);
flashlight.position.set(0.25, 1.05, 0.35);
const flashlightTarget = new THREE.Object3D();
flashlightTarget.position.set(0.25, 0.9, 6.8);
flashlight.target = flashlightTarget;

const beamGeo = new THREE.ConeGeometry(1.75, 5.5, 20, 1, true);
beamGeo.translate(0, -2.75, 0);
beamGeo.rotateX(-Math.PI / 2);
const beamMat = new THREE.MeshBasicMaterial({
  color: 0xfef08a,
  transparent: true,
  opacity: 0.11,
  side: THREE.DoubleSide,
  depthWrite: false
});
const flashlightBeam = new THREE.Mesh(beamGeo, beamMat);
flashlightBeam.position.copy(flashlight.position);
flashlight.visible = false;
flashlightBeam.visible = false;
playerGroup.add(flashlight, flashlightTarget, flashlightBeam);

let flashlightBattery = 100;
let flashlightOn = false;
let horrorBatteries = [];

function updateFlashlightHUD() {
  const pill = document.getElementById("flashlightStatPill");
  if (!pill) return;
  const pct = Math.round(flashlightBattery);
  if (flashlightBattery <= 0) {
    pill.textContent = "🪫 手電筒 [T]: 沒電 (0%)";
    pill.style.borderColor = "rgba(239, 68, 68, 0.5)";
  } else if (flashlightOn) {
    pill.textContent = `🔦 手電筒 [T]: 開啟 (${pct}%)`;
    pill.style.borderColor = "rgba(250, 204, 21, 0.75)";
  } else {
    pill.textContent = `🔦 手電筒 [T]: 關閉 (${pct}%)`;
    pill.style.borderColor = "rgba(148, 163, 184, 0.35)";
  }
}

function setFlashlightState(on) {
  if (on && flashlightBattery <= 0) {
    flashlightOn = false;
    flashlight.visible = false;
    flashlightBeam.visible = false;
    updateFlashlightHUD();
    return;
  }
  flashlightOn = on;
  flashlight.visible = on;
  flashlightBeam.visible = on;
  updateFlashlightHUD();
}

scene.add(playerGroup);

function applyRoleSwitch(newRoleIdx) {
  selectedRoleIdx = newRoleIdx % ROLES.length;
  const role = ROLES[selectedRoleIdx];

  const prevPos = playerGroup.position.clone();
  const prevRotY = playerGroup.rotation.y;
  scene.remove(playerGroup);

  playerRig = createAnimeCharacterRig(role);
  playerGroup = playerRig.root;
  playerGroup.position.copy(prevPos);
  playerGroup.rotation.y = prevRotY;
  playerGroup.add(lanternLight, flashlight, flashlightTarget, flashlightBeam);
  if (myEmojiSprite && Date.now() < myEmojiExpireAt) {
    playerGroup.add(myEmojiSprite);
  }
  setFlashlightState(flashlightOn);

  lanternLight.distance = role.lanternRange;
  lanternLight.intensity = currentMode === "horror" ? 0.42 : role.lanternIntensity;
  currentShield = role.shieldMax;
  ultCooldownMax = role.ult.cooldown;
  ultCooldownRemaining = 0;

  if (gameStarted) {
    myNameplate = createNameplateSprite(`${playerName}（${role.shortName}）`, "#facc15", playerHp, MAX_HP);
    playerGroup.add(myNameplate);
  }
  scene.add(playerGroup);

  const hudRole = document.getElementById("hudRoleName");
  if (hudRole) hudRole.textContent = `${playerName}（${role.shortName}）`;
  const shieldPill = document.getElementById("shieldStatPill");
  if (shieldPill) {
    if (role.shieldMax > 0) {
      shieldPill.style.display = "inline-block";
      document.getElementById("shieldCount").textContent = currentShield;
    } else {
      shieldPill.style.display = "none";
    }
  }
  updateUltCooldownUI();
  spawnJumpShockwave(playerGroup.position, role.accentHex);
}

// ==========================================
// 6. 戰鬥特效、怪物與三種恐怖老宅鬼魂
// ==========================================
const activeParticles = [];
const activeShockwaves = [];
const activeSlashes = [];
const activeUltDomes = [];
let worldMonsters = [];
let animatedPaintings = [];

let ultCooldownRemaining = 0;
let ultCooldownMax = 6.5;

function updateUltCooldownUI() {
  const label = document.getElementById("ultCdLabel");
  const fill = document.getElementById("ultCdFill");
  if (!label || !fill) return;

  if (ultCooldownRemaining <= 0) {
    label.textContent = "⚡ [Q] 大絕招就緒";
    fill.style.width = "100%";
    fill.classList.remove("cooling");
  } else {
    const ratio = Math.max(0, Math.min(1, 1 - ultCooldownRemaining / ultCooldownMax));
    label.textContent = `⏳ [Q] 冷卻中 ${ultCooldownRemaining.toFixed(1)}s`;
    fill.style.width = `${(ratio * 100).toFixed(1)}%`;
    fill.classList.add("cooling");
  }
}

function damageMonster(mon, amount, roleAccentHex) {
  if (!mon.alive) return;
  mon.hp -= amount;
  mon.hitFlash = 0.28;
  mon.updateHpTag(Math.max(0, mon.hp));
  spawnJumpShockwave({ x: mon.x, y: mon.y || 0, z: mon.z }, roleAccentHex);

  if (mon.hp <= 0) {
    mon.alive = false;
    mon.mesh.visible = false;
    const box = document.getElementById("nearbyRuneBox");
    if (box) {
      box.innerHTML = `<strong style="color:#34d399;">⚔️ 驅散【${mon.name}】！</strong><p>成功擊退威脅，前方暫時安全了！</p>`;
    }
  }
}

function triggerUltimateSkill() {
  if (!gameStarted || isDead || hasWon || ultCooldownRemaining > 0) return;

  const role = ROLES[selectedRoleIdx];
  const ult = role.ult;
  ultCooldownMax = ult.cooldown;
  ultCooldownRemaining = ult.cooldown;
  updateUltCooldownUI();
  attackAnimTimer = 0.32;

  const domeGroup = new THREE.Group();
  domeGroup.position.set(playerGroup.position.x, playerGroup.position.y + 0.08, playerGroup.position.z);

  const ringMat = new THREE.MeshBasicMaterial({
    color: ult.color,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide
  });
  const outerAura = new THREE.Mesh(new THREE.RingGeometry(0.5, 1.0, 36), ringMat);
  outerAura.rotation.x = -Math.PI / 2;

  const pillarMat = new THREE.MeshBasicMaterial({
    color: ult.color,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide
  });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 4.5, 24, 1, true), pillarMat);
  pillar.position.y = 2.25;

  domeGroup.add(outerAura, pillar);
  vfxGroup.add(domeGroup);

  activeUltDomes.push({
    group: domeGroup,
    ringMat,
    pillarMat,
    maxRadius: ult.radius,
    life: 0.65,
    maxLife: 0.65
  });

  let hitCount = 0;
  for (const mon of worldMonsters) {
    if (!mon.alive) continue;
    if (Math.abs((mon.y || 0) - playerGroup.position.y) > 2.2) continue;
    const dist = Math.hypot(mon.x - playerGroup.position.x, mon.z - playerGroup.position.z);
    if (dist <= ult.radius) {
      hitCount++;
      damageMonster(mon, ult.damage, ult.color);
    }
  }

  if (ult.healHp > 0 && playerHp < MAX_HP) {
    playerHp = Math.min(MAX_HP, playerHp + ult.healHp);
    updatePlayerHpUI();
  }

  const box = document.getElementById("nearbyRuneBox");
  if (box) {
    box.innerHTML = `<strong style="color:#fde047;">⚡ 施放【${ult.name}】！</strong><p>範圍內命中 ${hitCount} 名敵人（造成 ${ult.damage} 點傷害）${
      ult.healHp > 0 ? "，並恢復生命值！" : "！"
    }</p>`;
  }
}

function spawnDashTrail(pos, colorHex) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 });
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mat);
  mesh.position.set(
    pos.x + (Math.random() - 0.5) * 0.5,
    pos.y + 0.18 + Math.random() * 0.45,
    pos.z + (Math.random() - 0.5) * 0.5
  );
  vfxGroup.add(mesh);
  activeParticles.push({ mesh, mat, vy: 0.4 + Math.random() * 0.4, life: 0.48, maxLife: 0.48 });
}

function spawnJumpShockwave(pos, colorHex) {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.58, 28), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(pos.x, (pos.y || 0) + 0.06, pos.z);
  vfxGroup.add(ring);
  activeShockwaves.push({ mesh: ring, mat, life: 0.55, maxLife: 0.55 });
}

function triggerWeaponAttack() {
  if (!gameStarted || isDead || hasWon || attackAnimTimer > 0) return;
  attackAnimTimer = 0.32;

  const role = ROLES[selectedRoleIdx];
  const slashMat = new THREE.MeshBasicMaterial({
    color: role.accentHex,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide
  });
  const slashMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 1.45, 24, 1, -Math.PI * 0.35, Math.PI * 0.7),
    slashMat
  );
  slashMesh.rotation.x = -Math.PI / 2;
  slashMesh.rotation.z = -playerGroup.rotation.y + Math.PI / 2;

  const dirX = Math.sin(playerGroup.rotation.y);
  const dirZ = Math.cos(playerGroup.rotation.y);
  slashMesh.position.set(
    playerGroup.position.x + dirX * 1.1,
    playerGroup.position.y + 1.1,
    playerGroup.position.z + dirZ * 1.1
  );
  vfxGroup.add(slashMesh);

  activeSlashes.push({
    mesh: slashMesh,
    mat: slashMat,
    vx: dirX * 13.5,
    vz: dirZ * 13.5,
    y: playerGroup.position.y,
    life: 0.36,
    maxLife: 0.36,
    hitIds: new Set()
  });
}

window.addEventListener("mousedown", (e) => {
  if (e.target === renderer.domElement && e.button === 0) {
    triggerWeaponAttack();
  }
});

function createHorrorGhost(ghostType, x, y, z, labelName, floorIdx) {
  const mGroup = new THREE.Group();
  mGroup.position.set(x, y, z);
  const flashMaterials = [];
  let specialAnimPart = null;

  if (ghostType === "sadako") {
    const dressMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x1e293b,
      emissiveIntensity: 0.45,
      roughness: 0.85,
      side: THREE.DoubleSide
    });
    const blackHairMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9, side: THREE.DoubleSide });
    const paleSkinMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 });
    const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    flashMaterials.push({ mat: dressMat, orig: 0xe2e8f0 });

    const gown = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.85, 18, 1, true), dressMat);
    gown.position.y = 1.05;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), paleSkinMat);
    head.position.y = 2.02;
    const curtainHair = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.95, 16, 1, true),
      blackHairMat
    );
    curtainHair.position.set(0, 1.72, 0.03);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), redGlowMat);
    eyeL.position.set(-0.08, 1.98, 0.25);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08;

    const armGroup = new THREE.Group();
    armGroup.position.y = 1.65;
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.85, 8), paleSkinMat);
    armL.position.set(-0.28, 0, 0.35);
    armL.rotation.x = Math.PI / 2;
    const armR = armL.clone();
    armR.position.x = 0.28;
    armGroup.add(armL, armR);
    specialAnimPart = armGroup;

    mGroup.add(gown, head, curtainHair, eyeL, eyeR, armGroup);
  } else if (ghostType === "headless") {
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.65 });
    const neckGlowMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    flashMaterials.push({ mat: armorMat, orig: 0x18181b });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.44, 1.65, 14), armorMat);
    body.position.y = 1.15;
    const neckFlame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.38, 10), neckGlowMat);
    neckFlame.position.y = 2.08;

    const lanternPivot = new THREE.Group();
    lanternPivot.position.set(-0.68, 1.35, 0.32);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6), armorMat);
    chain.position.y = -0.25;
    const ghostLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lanternMat);
    ghostLantern.position.y = -0.58;
    lanternPivot.add(chain, ghostLantern);
    specialAnimPart = lanternPivot;

    const cleaver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.35), armorMat);
    cleaver.position.set(0.68, 1.1, 0.35);
    cleaver.rotation.x = 0.55;

    mGroup.add(body, neckFlame, lanternPivot, cleaver);
  } else {
    const redDressMat = new THREE.MeshStandardMaterial({
      color: 0x9f1239,
      emissive: 0x4c0519,
      emissiveIntensity: 0.65,
      roughness: 0.5,
      side: THREE.DoubleSide
    });
    const veilMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    const wispMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    flashMaterials.push({ mat: redDressMat, orig: 0x9f1239 });

    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.75, 18, 1, true), redDressMat);
    skirt.position.y = 0.95;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    head.position.y = 1.98;
    const redVeil = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.54), veilMat);
    redVeil.position.y = 1.96;

    const wispOrbit = new THREE.Group();
    wispOrbit.position.y = 1.45;
    for (let w = 0; w < 3; w++) {
      const a = (w / 3) * Math.PI * 2;
      const wisp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), wispMat);
      wisp.position.set(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85);
      wispOrbit.add(wisp);
    }
    specialAnimPart = wispOrbit;

    mGroup.add(skirt, head, redVeil, wispOrbit);
  }

  const hpMax = 3;
  let nameplate = createNameplateSprite(`👻 ${labelName}`, "#f43f5e", hpMax, hpMax);
  nameplate.position.y = 2.65;
  mGroup.add(nameplate);
  worldGroup.add(mGroup);

  return {
    id: "ghost-" + Math.random().toString(36).slice(2, 7),
    name: labelName,
    decorType: "horror",
    ghostType,
    floorIdx,
    baseX: x,
    baseZ: z,
    x,
    y,
    z,
    hp: hpMax,
    maxHp: hpMax,
    alive: true,
    hitFlash: 0,
    attackCooldown: 0,
    stunTimer: 0,
    mesh: mGroup,
    flashMaterials,
    specialAnimPart,
    updateHpTag: (newHp) => {
      mGroup.remove(nameplate);
      nameplate = createNameplateSprite(`👻 ${labelName}`, "#f43f5e", newHp, hpMax);
      nameplate.position.y = 2.65;
      mGroup.add(nameplate);
    }
  };
}

function createUniqueMonster(decorType, x, z, labelName) {
  const mGroup = new THREE.Group();
  mGroup.position.set(x, 0, z);
  const flashMaterials = [];
  let specialAnimPart = null;

  if (decorType === "christmas") {
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.35, metalness: 0.15 });
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
      roughness: 0.15
    });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
    flashMaterials.push({ mat: snowMat, orig: 0xe0f2fe }, { mat: iceMat, orig: 0x38bdf8 });

    const lowerBody = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), snowMat);
    lowerBody.position.y = 0.62;
    const upperBody = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), snowMat);
    upperBody.position.y = 1.42;

    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 1.42, 0.32);
    const iceCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), iceMat);
    coreGroup.add(iceCore);
    specialAnimPart = coreGroup;

    const armL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 6), iceMat);
    armL.position.set(-0.78, 1.42, 0);
    armL.rotation.z = Math.PI * 0.42;
    const armR = armL.clone();
    armR.position.x = 0.78;
    armR.rotation.z = -Math.PI * 0.42;

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.65, 12), hatMat);
    cap.position.y = 2.08;
    cap.rotation.x = -0.18;

    mGroup.add(lowerBody, upperBody, coreGroup, armL, armR, cap);
  } else if (decorType === "banquet") {
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4, metalness: 0.45 });
    const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    flashMaterials.push({ mat: crimsonMat, orig: 0x991b1b }, { mat: darkSteelMat, orig: 0x1e293b });

    const greaveL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.75, 10), darkSteelMat);
    greaveL.position.set(-0.24, 0.38, 0);
    const greaveR = greaveL.clone();
    greaveR.position.x = 0.24;
    const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 1.05, 12), darkSteelMat);
    cuirass.position.y = 1.15;
    const cape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.62, 1.25, 14, 1, true, Math.PI * 0.65, Math.PI * 0.7),
      crimsonMat
    );
    cape.position.set(0, 1.02, -0.18);
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.52, 12), darkSteelMat);
    helm.position.y = 1.92;
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 6), crimsonMat);
    crest.position.set(0, 2.38, -0.05);
    crest.rotation.x = -0.35;
    const visorEye = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.15), eyeMat);
    visorEye.position.set(0, 1.92, 0.28);

    const halberdPivot = new THREE.Group();
    halberdPivot.position.set(0.62, 1.15, 0.2);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8), goldMat);
    const axeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.05), crimsonMat);
    axeBlade.position.set(0.18, 0.82, 0);
    halberdPivot.add(pole, axeBlade);
    specialAnimPart = halberdPivot;

    mGroup.add(greaveL, greaveR, cuirass, cape, helm, crest, visorEye, halberdPivot);
  } else {
    const bioMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.75,
      roughness: 0.35
    });
    const fleshMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
    const glowEyeMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    flashMaterials.push({ mat: bioMat, orig: 0x10b981 }, { mat: fleshMat, orig: 0x334155 });

    const mutantCore = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 16), fleshMat);
    mutantCore.scale.set(1.1, 1.25, 0.95);
    mutantCore.position.y = 1.05;
    const bioVein = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 10, 20), bioMat);
    bioVein.position.set(0, 1.15, 0.35);
    const headSkull = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), fleshMat);
    headSkull.position.y = 1.95;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), glowEyeMat);
    eyeL.position.set(-0.14, 1.98, 0.3);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.14;

    const tentacleGroup = new THREE.Group();
    tentacleGroup.position.y = 1.1;
    for (let t = 0; t < 4; t++) {
      const a = (t / 4) * Math.PI * 2 + 0.4;
      const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.1, 8), bioMat);
      tent.position.set(Math.cos(a) * 0.68, 0.15, Math.sin(a) * 0.68);
      tent.rotation.z = -Math.cos(a) * 0.65;
      tent.rotation.x = Math.sin(a) * 0.65;
      tentacleGroup.add(tent);
    }
    specialAnimPart = tentacleGroup;

    mGroup.add(mutantCore, bioVein, headSkull, eyeL, eyeR, tentacleGroup);
  }

  const hpMax = 3;
  let nameplate = createNameplateSprite(`👾 ${labelName}`, "#f43f5e", hpMax, hpMax);
  nameplate.position.y = 2.75;
  mGroup.add(nameplate);
  worldGroup.add(mGroup);

  return {
    id: "mon-" + Math.random().toString(36).slice(2, 7),
    name: labelName,
    decorType,
    baseX: x,
    baseZ: z,
    x,
    y: 0,
    z,
    hp: hpMax,
    maxHp: hpMax,
    alive: true,
    hitFlash: 0,
    attackCooldown: 0,
    stunTimer: 0,
    mesh: mGroup,
    flashMaterials,
    specialAnimPart,
    updateHpTag: (newHp) => {
      mGroup.remove(nameplate);
      nameplate = createNameplateSprite(`👾 ${labelName}`, "#f43f5e", newHp, hpMax);
      nameplate.position.y = 2.75;
      mGroup.add(nameplate);
    }
  };
}

function createAnimatedHarryPotterPainting(styleIdx = 0) {
  const frameGroup = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.82, roughness: 0.22 });

  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 0.24), goldMat);
  frameTop.position.y = 1.45;
  const frameBot = frameTop.clone();
  frameBot.position.y = -1.45;
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.9, 0.24), goldMat);
  frameL.position.x = -1.06;
  const frameR = frameL.clone();
  frameR.position.x = 1.06;

  const canvasEl = document.createElement("canvas");
  canvasEl.width = 256;
  canvasEl.height = 320;
  const ctx = canvasEl.getContext("2d");
  const tex = new THREE.CanvasTexture(canvasEl);

  const artPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.98, 2.72),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  artPlane.position.z = 0.04;

  frameGroup.add(frameTop, frameBot, frameL, frameR, artPlane);

  animatedPaintings.push((elapsed) => {
    const t = elapsed * (1.4 + styleIdx * 0.35);
    ctx.clearRect(0, 0, 256, 320);

    if (styleIdx === 0) {
      const grad = ctx.createLinearGradient(0, 0, 0, 320);
      grad.addColorStop(0, "#1e1b4b");
      grad.addColorStop(1, "#4c0519");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 320);

      const bobY = Math.sin(t * 2) * 8;
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.arc(128, 125 + bobY, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#be123c";
      ctx.beginPath();
      ctx.moveTo(76, 290);
      ctx.lineTo(100, 165 + bobY);
      ctx.lineTo(156, 165 + bobY);
      ctx.lineTo(180, 290);
      ctx.closePath();
      ctx.fill();

      const waveAngle = Math.sin(t * 4) * 0.65;
      ctx.save();
      ctx.translate(154, 185 + bobY);
      ctx.rotate(waveAngle);
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(42, -45);
      ctx.stroke();
      ctx.restore();
    } else if (styleIdx === 1) {
      ctx.fillStyle = "#290412";
      ctx.fillRect(0, 0, 256, 320);

      const cx = 128 + Math.cos(t * 1.8) * 26;
      const cy = 175 + Math.sin(t * 3.6) * 10;
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(128, 175, 68 + Math.sin(t * 2.5) * 10, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#fda4af";
      ctx.beginPath();
      ctx.arc(cx, cy - 35, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx - 38, cy + 75);
      ctx.lineTo(cx + 38, cy + 75);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, 256, 320);

      const birdX = 128 + Math.sin(t * 2.1) * 58;
      const birdY = 155 + Math.cos(t * 4.2) * 24;
      const wingY = Math.sin(t * 8) * 34;

      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.ellipse(birdX, birdY, 32, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.moveTo(birdX - 10, birdY);
      ctx.lineTo(birdX - 55, birdY + wingY);
      ctx.lineTo(birdX + 12, birdY - 6);
      ctx.closePath();
      ctx.fill();
    }

    tex.needsUpdate = true;
  });

  return frameGroup;
}

const senseRuneCircle = new THREE.Group();
const senseOuter = new THREE.Mesh(
  new THREE.RingGeometry(1.15, 1.32, 32),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
);
senseOuter.rotation.x = -Math.PI / 2;
const senseInner = new THREE.Mesh(
  new THREE.RingGeometry(0.68, 0.8, 6),
  new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
);
senseInner.rotation.x = -Math.PI / 2;
senseInner.position.y = 0.02;
senseRuneCircle.add(senseOuter, senseInner);
senseRuneCircle.visible = false;
vfxGroup.add(senseRuneCircle);

function updateVFX(dt, elapsed) {
  if (attackAnimTimer > 0) attackAnimTimer = Math.max(0, attackAnimTimer - dt);
  if (ultCooldownRemaining > 0) {
    ultCooldownRemaining = Math.max(0, ultCooldownRemaining - dt);
    updateUltCooldownUI();
  }

  for (let i = activeUltDomes.length - 1; i >= 0; i--) {
    const ud = activeUltDomes[i];
    ud.life -= dt;
    if (ud.life <= 0) {
      vfxGroup.remove(ud.group);
      activeUltDomes.splice(i, 1);
    } else {
      const progress = 1 - ud.life / ud.maxLife;
      const scaleR = 1 + progress * (ud.maxRadius - 1);
      ud.group.scale.set(scaleR, 1, scaleR);
      ud.ringMat.opacity = (1 - progress) * 0.9;
      ud.pillarMat.opacity = (1 - progress) * 0.26;
    }
  }

  for (let i = activeParticles.length - 1; i >= 0; i--) {
    const p = activeParticles[i];
    p.life -= dt;
    if (p.life <= 0) {
      vfxGroup.remove(p.mesh);
      activeParticles.splice(i, 1);
    } else {
      const ratio = p.life / p.maxLife;
      p.mesh.position.y += p.vy * dt;
      p.mesh.rotation.y += dt * 4;
      p.mesh.scale.setScalar(ratio);
      p.mat.opacity = ratio * 0.85;
    }
  }

  for (let i = activeShockwaves.length - 1; i >= 0; i--) {
    const sw = activeShockwaves[i];
    sw.life -= dt;
    if (sw.life <= 0) {
      vfxGroup.remove(sw.mesh);
      activeShockwaves.splice(i, 1);
    } else {
      const progress = 1 - sw.life / sw.maxLife;
      const sc = 1 + progress * 3.2;
      sw.mesh.scale.set(sc, sc, 1);
      sw.mat.opacity = (1 - progress) * 0.85;
    }
  }

  for (let i = activeSlashes.length - 1; i >= 0; i--) {
    const sl = activeSlashes[i];
    sl.life -= dt;
    if (sl.life <= 0) {
      vfxGroup.remove(sl.mesh);
      activeSlashes.splice(i, 1);
    } else {
      sl.mesh.position.x += sl.vx * dt;
      sl.mesh.position.z += sl.vz * dt;
      const ratio = sl.life / sl.maxLife;
      sl.mesh.scale.setScalar(1 + (1 - ratio) * 0.7);
      sl.mat.opacity = ratio * 0.92;

      for (const mon of worldMonsters) {
        if (!mon.alive || sl.hitIds.has(mon.id)) continue;
        if (Math.abs((mon.y || 0) - (sl.y || 0)) > 2.2) continue;
        const dist = Math.hypot(sl.mesh.position.x - mon.x, sl.mesh.position.z - mon.z);
        if (dist < 1.65) {
          sl.hitIds.add(mon.id);
          damageMonster(mon, 1, ROLES[selectedRoleIdx].accentHex);
        }
      }
    }
  }

  if (senseRuneCircle.visible) {
    senseOuter.rotation.z = elapsed * 1.6;
    senseInner.rotation.z = -elapsed * 2.4;
  }
}

// ==========================================
// 7. 聖物與恐怖物品造型建構器
// ==========================================
const MAX_HP = 3;
let playerHp = MAX_HP;
let invulnTimer = 0;

function updatePlayerHpUI() {
  const pill = document.getElementById("hpStatPill");
  const hearts = "❤️".repeat(Math.max(0, playerHp)) + "🖤".repeat(Math.max(0, MAX_HP - playerHp));
  if (pill) pill.textContent = `${hearts} 生命: ${playerHp} / ${MAX_HP}`;

  if (gameStarted) {
    const role = ROLES[selectedRoleIdx];
    if (myNameplate) playerGroup.remove(myNameplate);
    myNameplate = createNameplateSprite(`${playerName}（${role.shortName}）`, "#facc15", playerHp, MAX_HP);
    playerGroup.add(myNameplate);
  }
}

function createPhysicalRelicMesh(kind, colorHex) {
  const g = new THREE.Group();
  const accentMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.75,
    metalness: 0.5,
    roughness: 0.25
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.2 });

  if (kind === "star") {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), accentMat);
    const ray1 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.5, 4), goldMat);
    const ray2 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.5, 4), goldMat);
    ray2.rotation.z = Math.PI / 2;
    g.add(core, ray1, ray2);
  } else if (kind === "bell") {
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.8, 16), goldMat);
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), accentMat);
    clapper.position.y = -0.42;
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.2), accentMat);
    bow.position.y = 0.42;
    g.add(bell, clapper, bow);
  } else if (kind === "box") {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.85), accentMat);
    const ribbonV = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.78, 0.18), goldMat);
    const ribbonH = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.9), goldMat);
    g.add(box, ribbonV, ribbonH);
  } else if (kind === "goblet") {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.14, 0.55, 16), accentMat);
    bowl.position.y = 0.28;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 10), goldMat);
    stem.position.y = -0.18;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.08, 16), goldMat);
    base.position.y = -0.4;
    g.add(bowl, stem, base);
  } else if (kind === "crown") {
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.11, 10, 24), goldMat);
    circlet.rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 6), accentMat);
      spike.position.set(Math.cos(a) * 0.45, 0.2, Math.sin(a) * 0.45);
      g.add(spike);
    }
    g.add(circlet);
  } else if (kind === "doll") {
    const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const dress = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.72, 14), accentMat);
    dress.position.y = -0.15;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), porcelainMat);
    head.position.y = 0.36;
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.05), new THREE.MeshBasicMaterial({ color: 0x090d16 }));
    crack.position.set(0.07, 0.36, 0.22);
    crack.rotation.z = 0.28;
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.12), goldMat);
    bow.position.y = 0.6;
    g.add(dress, head, crack, bow);
  } else if (kind === "grimoire") {
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.85, 0.2), accentMat);
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.8, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
    );
    pages.position.x = 0.03;
    const sigil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 18), goldMat);
    sigil.position.z = 0.11;
    g.add(cover, pages, sigil);
  } else if (kind === "mirror") {
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 20), goldMat);
    frame.rotation.x = Math.PI / 2;
    frame.position.y = 0.2;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.12, 20), accentMat);
    glass.rotation.x = Math.PI / 2;
    glass.position.y = 0.2;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 10), goldMat);
    handle.position.y = -0.35;
    g.add(frame, glass, handle);
  } else if (kind === "syringe") {
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.95, 14),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.8 })
    );
    barrel.rotation.z = Math.PI / 4;
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.65, 12), accentMat);
    liquid.rotation.z = Math.PI / 4;
    const needle = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.45, 8), goldMat);
    needle.rotation.z = -Math.PI * 0.75;
    needle.position.set(0.55, 0.55, 0);
    g.add(barrel, liquid, needle);
  } else if (kind === "monitor") {
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.68, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    const wave = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.28), accentMat);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.35), goldMat);
    stand.position.y = -0.42;
    g.add(screen, wave, stand);
  } else {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 10, 20), goldMat);
    ring.position.set(-0.32, 0, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 10), accentMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0.28, 0, 0);
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.12), goldMat);
    tooth.position.set(0.52, -0.12, 0);
    g.add(ring, shaft, tooth);
  }

  return g;
}

// ==========================================
// 8. 皇家城堡大廳（中央大型水晶吊燈、全服實體留言板、星穹鏡殿換裝台、B1 通道）
// ==========================================
let currentMode = "lobby";
let selectedMapIdx = -1;
let gameStarted = false;
let isDead = false;
let hasWon = false;
let deathCount = 0;
let currentShield = 0;
let playerName = "星穹旅人";

let wallBoxes = [];
let trapList = [];
let secretDoors = [];
let secretTeleporters = [];
let teleportCooldown = 0;
let flickeringLights = [];
let relicMeshes = [];
let lobbyPortals = [];
let lobbyAstrolabe = null;
let grandChandelierGroup = null;
let wardrobeMirrorsGroup = null;
let lobbyWardrobeZone = null;
let lobbyBoardZone = null;
let lobbyBoardCanvas = null;
let lobbyBoardTexture = null;
let b1StairsZone = null;
let portalMesh = null;
let snowParticles = null;
let spawnPos = { x: 0, z: 24 };

// 聖誕場景專屬狀態
let rollingSnowballs = [];
let christmasHealTrees = [];
let christmasHealRoomZone = null;
let christmasWarpDoors = [];

// 宴會廳與病院隱藏補血房間狀態
let themeHealRoomZone = null;
let themeSecretEntrances = [];

let horrorStairs = [];
let horrorExitDoor = null;
let currentPlayerFloorY = 0;

function updateLobbyBoard3DTexture() {
  if (!lobbyBoardCanvas || !lobbyBoardTexture) return;
  const ctx = lobbyBoardCanvas.getContext("2d");
  const w = lobbyBoardCanvas.width;
  const h = lobbyBoardCanvas.height;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#0f172a");
  grad.addColorStop(1, "#1e293b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = "#facc15";
  ctx.font = "bold 26px 'Noto Sans TC', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("📜 星穹皇家大廳・全服即時留言板", w / 2, 42);

  const lobbyMsgs = messages.filter((m) => (m.mapId ?? 0) === -1).slice(-4).reverse();
  ctx.textAlign = "left";
  lobbyMsgs.forEach((m, i) => {
    const y = 74 + i * 54;
    ctx.fillStyle = m.isWarn ? "rgba(159, 18, 57, 0.55)" : "rgba(30, 58, 138, 0.5)";
    ctx.beginPath();
    ctx.roundRect(22, y, w - 44, 46, 8);
    ctx.fill();

    ctx.fillStyle = m.isWarn ? "#fda4af" : "#7dd3fc";
    ctx.font = "bold 16px 'Noto Sans TC', sans-serif";
    ctx.fillText(`${m.author}：`, 32, y + 20);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "16px 'Noto Sans TC', sans-serif";
    const clipped = m.text.length > 26 ? m.text.slice(0, 26) + "..." : m.text;
    ctx.fillText(clipped, 32, y + 39);
  });

  lobbyBoardTexture.needsUpdate = true;
}

function buildGrandCrystalChandelier(x, y, z) {
  const chand = new THREE.Group();
  chand.position.set(x, y, z);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.88, roughness: 0.16 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
    metalness: 0.3,
    roughness: 0.08,
    transparent: true,
    opacity: 0.92
  });
  const candleGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const ceilingCrown = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.6, 0.8, 16), goldMat);
  ceilingCrown.position.y = 3.2;
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 10), goldMat);
  chain.position.y = 1.6;
  chand.add(ceilingCrown, chain);

  const tiers = [
    { radius: 4.8, y: 0, drops: 24, dropLen: 1.35 },
    { radius: 3.3, y: -1.15, drops: 18, dropLen: 1.15 },
    { radius: 1.9, y: -2.15, drops: 12, dropLen: 0.95 }
  ];

  tiers.forEach((tier) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(tier.radius, 0.14, 12, 40), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = tier.y;
    chand.add(ring);

    for (let i = 0; i < tier.drops; i++) {
      const a = (i / tier.drops) * Math.PI * 2;
      const px = Math.cos(a) * tier.radius;
      const pz = Math.sin(a) * tier.radius;

      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
      prism.scale.set(0.65, tier.dropLen * 2.2, 0.65);
      prism.position.set(px, tier.y - tier.dropLen * 0.55, pz);
      chand.add(prism);

      if (i % 2 === 0) {
        const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 8), goldMat);
        candle.position.set(px, tier.y + 0.22, pz);
        const flame = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), candleGlowMat);
        flame.position.set(px, tier.y + 0.46, pz);
        chand.add(candle, flame);
      }
    }
  });

  const centerDrop = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 1), crystalMat);
  centerDrop.scale.set(0.85, 1.45, 0.85);
  centerDrop.position.y = -3.35;
  chand.add(centerDrop);

  const mainLight = new THREE.PointLight(0xfef3c7, 3.6, 56);
  mainLight.position.set(0, -1.5, 0);
  const skyTintLight = new THREE.PointLight(0x7dd3fc, 1.5, 36);
  skyTintLight.position.set(0, -3.2, 0);
  chand.add(mainLight, skyTintLight);

  worldGroup.add(chand);
  return chand;
}

function buildStargazerWardrobeStage(wx, wz) {
  const stage = new THREE.Group();
  stage.position.set(wx, 0, wz);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.15 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.65 });
  const mirrorMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.42,
    metalness: 0.9,
    roughness: 0.08
  });
  const magicPinkMat = new THREE.MeshBasicMaterial({ color: 0xe879f9, side: THREE.DoubleSide });

  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.2, 0.26, 8), marbleMat);
  step1.position.y = 0.13;
  const trim1 = new THREE.Mesh(new THREE.TorusGeometry(4.85, 0.1, 10, 8), goldMat);
  trim1.rotation.x = Math.PI / 2;
  trim1.position.y = 0.27;

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.24, 32), velvetMat);
  step2.position.y = 0.38;
  const magicRing = new THREE.Mesh(new THREE.RingGeometry(2.7, 3.2, 32), magicPinkMat);
  magicRing.rotation.x = -Math.PI / 2;
  magicRing.position.y = 0.51;
  stage.add(step1, trim1, step2, magicRing);

  [-0.58, 0, 0.58].forEach((ang, idx) => {
    const mirrorPanel = new THREE.Group();
    const dist = 3.65;
    mirrorPanel.position.set(Math.sin(ang) * dist, 0.5, -Math.cos(ang) * dist);
    mirrorPanel.rotation.y = -ang;

    const frameW = idx === 1 ? 1.85 : 1.45;
    const frameH = idx === 1 ? 3.5 : 3.0;
    const backFrame = new THREE.Mesh(new THREE.BoxGeometry(frameW + 0.26, frameH + 0.26, 0.18), goldMat);
    backFrame.position.y = frameH / 2;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(frameW, frameH, 0.22), mirrorMat);
    glass.position.y = frameH / 2;

    const archCrown = new THREE.Mesh(new THREE.TorusGeometry(frameW * 0.45, 0.08, 10, 20, Math.PI), goldMat);
    archCrown.position.y = frameH + 0.12;
    const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), magicPinkMat);
    crownGem.position.y = frameH + 0.62;

    mirrorPanel.add(backFrame, glass, archCrown, crownGem);
    stage.add(mirrorPanel);
  });

  [
    [-3.4, 2.2], [3.4, 2.2], [-3.9, -1.6], [3.9, -1.6]
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.8, 14), marbleMat);
    col.position.set(px, 2.6, pz);
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goldMat);
    cap.position.set(px, 5.15, pz);
    stage.add(col, cap);
  });

  wardrobeMirrorsGroup = new THREE.Group();
  wardrobeMirrorsGroup.position.set(0, 5.3, 0);
  const canopyRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.09, 10, 32), goldMat);
  canopyRing1.rotation.x = Math.PI / 2;
  const canopyRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.06, 8, 28), magicPinkMat);
  canopyRing2.rotation.x = Math.PI / 2.4;
  wardrobeMirrorsGroup.add(canopyRing1, canopyRing2);
  stage.add(wardrobeMirrorsGroup);

  const stageLight = new THREE.PointLight(0xf0abfc, 2.1, 16);
  stageLight.position.set(0, 4.2, 0);
  stage.add(stageLight);

  const wardrobeTag = createNameplateSprite("👗 星穹鏡殿・英雄換裝台（靠近按 C 切換角色）", "#e879f9", 0, 0);
  wardrobeTag.scale.set(4.8, 0.84, 1);
  wardrobeTag.position.set(0, 6.2, 0);
  stage.add(wardrobeTag);

  ROLES.forEach((r, idx) => {
    const mini = createAnimeCharacterRig(r);
    mini.root.scale.setScalar(0.82);
    const angle = ((idx - 1.5) / 3) * Math.PI * 0.82;
    mini.root.position.set(Math.sin(angle) * 2.55, 0.5, -Math.cos(angle) * 1.95);
    stage.add(mini.root);
  });

  worldGroup.add(stage);
  return { x: wx, z: wz, radius: 4.8 };
}

function gridToWorld(r, c, gridLen = 15) {
  const offset = (gridLen * TILE_SIZE) / 2;
  return {
    x: c * TILE_SIZE - offset + TILE_SIZE / 2,
    z: r * TILE_SIZE - offset + TILE_SIZE / 2
  };
}

function clearCurrentWorld() {
  while (worldGroup.children.length > 0) {
    worldGroup.remove(worldGroup.children[0]);
  }
  wallBoxes = [];
  trapList = [];
  secretDoors = [];
  secretTeleporters = [];
  teleportCooldown = 0;
  worldMonsters = [];
  animatedPaintings = [];
  flickeringLights = [];
  relicMeshes = [];
  lobbyPortals = [];
  lobbyAstrolabe = null;
  grandChandelierGroup = null;
  wardrobeMirrorsGroup = null;
  lobbyWardrobeZone = null;
  lobbyBoardZone = null;
  lobbyBoardCanvas = null;
  lobbyBoardTexture = null;
  b1StairsZone = null;
  portalMesh = null;
  snowParticles = null;
  rollingSnowballs = [];
  christmasHealTrees = [];
  christmasHealRoomZone = null;
  christmasWarpDoors = [];
  themeHealRoomZone = null;
  themeSecretEntrances = [];
  horrorStairs = [];
  horrorExitDoor = null;
  horrorBatteries = [];
  currentPlayerFloorY = 0;
  senseRuneCircle.visible = false;
  setFlashlightState(flashlightOn);
}

function buildDoubleCastleDoor({ mapId, x, y = 0, z, rotY = 0, color, label, isHorrorDoor = false }) {
  const doorSpanW = 3.5;
  const halfDoorW = doorSpanW / 2;
  const doorHeight = 4.9;

  const pGroup = new THREE.Group();
  pGroup.position.set(x, y, z);
  pGroup.rotation.y = rotY;

  const goldMat = new THREE.MeshStandardMaterial({
    color: isHorrorDoor ? 0x7f1d1d : 0xfacc15,
    metalness: 0.78,
    roughness: 0.25
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    color: isHorrorDoor ? 0x1c1917 : 0xf8fafc,
    roughness: 0.38
  });

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 3.2), marbleMat);
  step1.position.y = 0.12;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.24, 2.5), goldMat);
  step2.position.y = 0.36;

  [-halfDoorW - 0.32, halfDoorW + 0.32].forEach((sx) => {
    const sideCol = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 5.8, 16), marbleMat);
    sideCol.position.set(sx, 3.1, 0);
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), goldMat);
    finial.position.set(sx, 6.25, 0);
    pGroup.add(sideCol, finial);
  });

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorSpanW + 1.2, 0.62, 0.9), goldMat);
  lintel.position.set(0, 5.5, 0);

  const vortexMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide
  });
  const vortex = new THREE.Mesh(new THREE.PlaneGeometry(doorSpanW - 0.2, doorHeight - 0.2), vortexMat);
  vortex.position.set(0, 0.48 + doorHeight / 2, 0);

  const leafMat = new THREE.MeshStandardMaterial({
    color: isHorrorDoor ? 0x291515 : 0x3b1d14,
    roughness: 0.55,
    metalness: 0.25
  });

  const leftPivot = new THREE.Group();
  leftPivot.position.set(-halfDoorW, 0.48, 0);
  const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(halfDoorW, doorHeight, 0.28), leafMat);
  leftLeaf.position.set(halfDoorW / 2, doorHeight / 2, 0);
  const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.15, doorHeight - 0.35, 0.34), goldMat);
  leftTrim.position.set(halfDoorW - 0.14, doorHeight / 2, 0);
  leftPivot.add(leftLeaf, leftTrim);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(halfDoorW, 0.48, 0);
  const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(halfDoorW, doorHeight, 0.28), leafMat);
  rightLeaf.position.set(-halfDoorW / 2, doorHeight / 2, 0);
  const rightTrim = new THREE.Mesh(new THREE.BoxGeometry(0.15, doorHeight - 0.35, 0.34), goldMat);
  rightTrim.position.set(-halfDoorW + 0.14, doorHeight / 2, 0);
  rightPivot.add(rightLeaf, rightTrim);

  const badge = createNameplateSprite(label, isHorrorDoor ? "#ef4444" : "#" + color.toString(16).padStart(6, "0"), 0, 0);
  badge.scale.set(4.1, 0.78, 1);
  badge.position.y = 6.75;

  pGroup.add(step1, step2, lintel, vortex, leftPivot, rightPivot, badge);
  worldGroup.add(pGroup);

  lobbyPortals.push({
    mapId,
    isHorrorDoor,
    x,
    y,
    z,
    rotY,
    halfDoorW,
    interactRadius: 4.2,
    enterRadius: 2.35,
    isOpen: false,
    openProgress: 0,
    leftPivot,
    rightPivot,
    vortexMat
  });
}

function buildCastleLobby() {
  clearCurrentWorld();
  currentMode = "lobby";
  selectedMapIdx = -1;

  scene.background = new THREE.Color(0x090e21);
  scene.fog = new THREE.FogExp2(0x090e21, 0.0072);
  ambientLight.color.setHex(0xdbeafe);
  ambientLight.intensity = 1.08;
  dirLight.intensity = 1.28;
  lanternLight.intensity = ROLES[selectedRoleIdx].lanternIntensity;

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.82, roughness: 0.2 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.12 });
  const palaceWallMat = new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.45, metalness: 0.22 });
  const dadoRailMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.72 });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.65 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c2d16, roughness: 0.7 });

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(84, 0.4, 84),
    new THREE.MeshStandardMaterial({ color: 0x151e34, roughness: 0.26, metalness: 0.38 })
  );
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  worldGroup.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(84, 0.5, 84),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
  );
  ceiling.position.y = 18.2;
  worldGroup.add(ceiling);

  const floorGrid = new THREE.GridHelper(82, 41, 0xfacc15, 0x2a3652);
  floorGrid.position.y = 0.01;
  worldGroup.add(floorGrid);

  const nsCarpet = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.04, 62), velvetMat);
  nsCarpet.position.set(0, 0.02, -2);
  const ewCarpet = new THREE.Mesh(new THREE.BoxGeometry(54, 0.04, 6.2), velvetMat);
  ewCarpet.position.set(0, 0.02, -6);
  worldGroup.add(nsCarpet, ewCarpet);

  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, 2);
  const fBase1 = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.0, 0.5, 36), marbleMat);
  fBase1.position.y = 0.25;
  const fRim1 = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.18, 12, 36), goldMat);
  fRim1.rotation.x = Math.PI / 2;
  fRim1.position.y = 0.52;
  const waterDisc = new THREE.Mesh(
    new THREE.CircleGeometry(4.25, 36),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 })
  );
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.y = 0.48;

  lobbyAstrolabe = new THREE.Group();
  lobbyAstrolabe.position.y = 2.55;
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.09, 10, 32), goldMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 10, 32), goldMat);
  ring2.rotation.x = Math.PI / 3;
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 0),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.7 })
  );
  lobbyAstrolabe.add(ring1, ring2, crystal);
  fountainGroup.add(fBase1, fRim1, waterDisc, lobbyAstrolabe);
  worldGroup.add(fountainGroup);
  wallBoxes.push({ minX: -4.7, maxX: 4.7, minZ: -2.7, maxZ: 6.7 });

  grandChandelierGroup = buildGrandCrystalChandelier(0, 14.6, 2);

  [
    [-11, 8], [11, 8], [-11, -16], [11, -16]
  ].forEach(([gx, gz]) => {
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.65, 20), marbleMat);
    planter.position.set(gx, 0.325, gz);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), emeraldMat);
    bush.position.set(gx, 1.35, gz);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), goldMat);
    orb.position.set(gx, 2.85, gz);
    worldGroup.add(planter, bush, orb);
    wallBoxes.push({ minX: gx - 2.1, maxX: gx + 2.1, minZ: gz - 2.1, maxZ: gz + 2.1 });
  });

  [
    { x: -19, z: 4, rotY: Math.PI / 2 },
    { x: 19, z: 4, rotY: -Math.PI / 2 },
    { x: -14, z: -24, rotY: 0 },
    { x: 14, z: -24, rotY: 0 }
  ].forEach((s) => {
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(s.x, 0, s.z);
    shelfGroup.rotation.y = s.rotY;

    const shelf = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.2, 1.1), woodMat);
    shelf.position.y = 2.1;
    for (let row = 0; row < 3; row++) {
      for (let b = -3; b <= 3; b++) {
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.65, 0.65),
          new THREE.MeshStandardMaterial({ color: (b + row) % 2 === 0 ? 0xdc2626 : 0x2563eb })
        );
        book.position.set(b * 0.52, 1.0 + row * 1.05, 0.25);
        shelfGroup.add(book);
      }
    }
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.95), goldMat);
    chest.position.set(0, 0.425, 1.35);
    shelfGroup.add(shelf, chest);
    worldGroup.add(shelfGroup);
    wallBoxes.push({ minX: s.x - 2.3, maxX: s.x + 2.3, minZ: s.z - 2.1, maxZ: s.z + 2.1 });
  });

  const outerWalls = [
    { x: 0, z: -40, w: 84, h: 18, d: 1.6 },
    { x: 0, z: 40, w: 84, h: 18, d: 1.6 },
    { x: -40, z: 0, w: 1.6, h: 18, d: 84 },
    { x: 40, z: -14, w: 1.6, h: 18, d: 52 },
    { x: 40, z: 33, w: 1.6, h: 18, d: 16 }
  ];
  outerWalls.forEach((wd) => {
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(wd.w, wd.h, wd.d), palaceWallMat);
    wMesh.position.set(wd.x, wd.h / 2, wd.z);
    worldGroup.add(wMesh);
  });

  const railNS = new THREE.Mesh(new THREE.BoxGeometry(82, 0.55, 1.85), dadoRailMat);
  const railW = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.55, 82), dadoRailMat);
  const railE1 = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.55, 52), dadoRailMat);
  railE1.position.set(40, 2.2, -14);
  const railE2 = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.55, 16), dadoRailMat);
  railE2.position.set(40, 2.2, 33);
  [railNS, railW].forEach((r) => {
    const rN = r.clone();
    rN.position.set(r === railNS ? 0 : -40, 2.2, r === railNS ? -40 : 0);
    const rS = r.clone();
    rS.position.set(r === railNS ? 0 : -40, 2.2, r === railNS ? 40 : 0);
    worldGroup.add(rN, rS);
  });
  worldGroup.add(railE1, railE2);

  for (let i = -32; i <= 32; i += 6.4) {
    const artN = createAnimatedHarryPotterPainting((Math.abs(i) / 6.4) % 3);
    artN.scale.setScalar(1.25);
    artN.position.set(i, 5.2, -39.05);
    worldGroup.add(artN);

    const artS = createAnimatedHarryPotterPainting((Math.abs(i) / 6.4 + 1) % 3);
    artS.scale.setScalar(1.25);
    artS.position.set(i, 5.2, 39.05);
    artS.rotation.y = Math.PI;
    worldGroup.add(artS);

    const artW = createAnimatedHarryPotterPainting((Math.abs(i) / 6.4 + 2) % 3);
    artW.scale.setScalar(1.25);
    artW.position.set(-39.05, 5.2, i);
    artW.rotation.y = Math.PI / 2;
    worldGroup.add(artW);
  }

  for (let zPos = -32; zPos <= 10; zPos += 6.4) {
    const artE = createAnimatedHarryPotterPainting((Math.abs(zPos) / 6.4 + 1) % 3);
    artE.scale.setScalar(1.25);
    artE.position.set(39.05, 5.2, zPos);
    artE.rotation.y = -Math.PI / 2;
    worldGroup.add(artE);
  }

  wallBoxes.push(
    { minX: -40, maxX: 40, minZ: -40.8, maxZ: -39.0 },
    { minX: -40, maxX: 40, minZ: 39.0, maxZ: 40.8 },
    { minX: -40.8, maxX: -39.0, minZ: -40, maxZ: 40 },
    { minX: 39.0, maxX: 40.8, minZ: -40, maxZ: 12.2 },
    { minX: 39.0, maxX: 40.8, minZ: 24.8, maxZ: 40 }
  );

  [
    [-16, -26], [16, -26],
    [-16, 16], [16, 16],
    [-28, -22], [28, -22],
    [-28, 12], [28, 8]
  ].forEach(([px, pz]) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.3, 2.3), goldMat);
    base.position.set(px, 0.65, pz);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.96, 16.5, 20), marbleMat);
    col.position.set(px, 9, pz);
    const pLight = new THREE.PointLight(0xfde047, 1.2, 24);
    pLight.position.set(px, 5.5, pz);
    worldGroup.add(base, col, pLight);
    wallBoxes.push({ minX: px - 1.25, maxX: px + 1.25, minZ: pz - 1.25, maxZ: pz + 1.25 });
  });

  buildDoubleCastleDoor({
    mapId: 1,
    x: -28,
    z: -6,
    rotY: Math.PI / 2,
    color: 0xf43f5e,
    label: "🥂 午夜宴會廳大門（西翼）"
  });
  buildDoubleCastleDoor({
    mapId: 0,
    x: 0,
    z: -32,
    rotY: 0,
    color: 0x22c55e,
    label: "🎄 聖誕奇蹟廣場大門（北翼）"
  });
  buildDoubleCastleDoor({
    mapId: 2,
    x: 28,
    z: -6,
    rotY: -Math.PI / 2,
    color: 0x38bdf8,
    label: "🏥 廢棄時空病院大門（東翼）"
  });

  const bx = 7.5;
  const bz = 4.5;
  const boardGroup = new THREE.Group();
  boardGroup.position.set(bx, 0, bz);
  const podium = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.25, 0.75), woodMat);
  podium.position.y = 0.625;
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.55, 0.25), goldMat);
  boardFrame.position.y = 2.45;

  lobbyBoardCanvas = document.createElement("canvas");
  lobbyBoardCanvas.width = 512;
  lobbyBoardCanvas.height = 300;
  lobbyBoardTexture = new THREE.CanvasTexture(lobbyBoardCanvas);
  updateLobbyBoard3DTexture();

  const boardScreen = new THREE.Mesh(
    new THREE.BoxGeometry(4.05, 2.2, 0.28),
    new THREE.MeshBasicMaterial({ map: lobbyBoardTexture })
  );
  boardScreen.position.y = 2.45;
  const boardTag = createNameplateSprite("📜 全服共同留言板（靠近按 E 輸入訊息）", "#38bdf8", 0, 0);
  boardTag.scale.set(4.5, 0.78, 1);
  boardTag.position.y = 4.15;
  boardGroup.add(podium, boardFrame, boardScreen, boardTag);
  worldGroup.add(boardGroup);
  wallBoxes.push({ minX: bx - 2.1, maxX: bx + 2.1, minZ: bz - 0.55, maxZ: bz + 0.55 });
  lobbyBoardZone = { x: bx, z: bz, radius: 3.8 };

  lobbyWardrobeZone = buildStargazerWardrobeStage(-22, 22);

  const b1Y = -6.5;
  const stairEntryX = 35.5;
  const stairEntryZ = 18.5;

  const rampGroup = new THREE.Group();
  for (let s = 0; s < 10; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.7, 7.6),
      new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.9 })
    );
    step.position.set(stairEntryX + s * 0.9, -0.35 - s * 0.65, stairEntryZ);
    rampGroup.add(step);
  }
  const downSign = createNameplateSprite("⬇️ B1 地下通道入口（按 E 走下地下一樓）", "#f87171", 0, 0);
  downSign.scale.set(4.3, 0.78, 1);
  downSign.position.set(stairEntryX - 1.2, 3.2, stairEntryZ);
  rampGroup.add(downSign);
  worldGroup.add(rampGroup);

  b1StairsZone = {
    x: stairEntryX + 0.3, // 原為 stairEntryX + 1.5，往前對齊斜坡入口
    y: 0,
    z: stairEntryZ,
    destX: 46,
    destY: b1Y,
    destZ: stairEntryZ,
    radius: 4.5 // 原為 3.2，放寬互動範圍方便按 E
  };

  const tunnelStartX = 44;
  const tunnelEndX = 94;
  const tunnelCenterZ = 18.5;
  const tunnelHalfW = 4.6;
  const tunnelH = 6.2;

  const brickMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.92 });
  const mossyMat = new THREE.MeshStandardMaterial({ color: 0x14261c, roughness: 0.95 });
  const rustIronMat = new THREE.MeshStandardMaterial({ color: 0x451a03, metalness: 0.65, roughness: 0.6 });
  const dangerYellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const dangerRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const tLen = tunnelEndX - tunnelStartX;
  const tMidX = (tunnelStartX + tunnelEndX) / 2;

  const tFloor = new THREE.Mesh(new THREE.BoxGeometry(tLen, 0.4, tunnelHalfW * 2), mossyMat);
  tFloor.position.set(tMidX, b1Y - 0.2, tunnelCenterZ);
  const tCeil = new THREE.Mesh(new THREE.BoxGeometry(tLen, 0.5, tunnelHalfW * 2), brickMat);
  tCeil.position.set(tMidX, b1Y + tunnelH, tunnelCenterZ);
  const tWallN = new THREE.Mesh(new THREE.BoxGeometry(tLen, tunnelH, 0.8), brickMat);
  tWallN.position.set(tMidX, b1Y + tunnelH / 2, tunnelCenterZ - tunnelHalfW);
  const tWallS = tWallN.clone();
  tWallS.position.z = tunnelCenterZ + tunnelHalfW;
  const tWallEnd = new THREE.Mesh(new THREE.BoxGeometry(0.8, tunnelH, tunnelHalfW * 2), brickMat);
  tWallEnd.position.set(tunnelEndX, b1Y + tunnelH / 2, tunnelCenterZ);
  worldGroup.add(tFloor, tCeil, tWallN, tWallS, tWallEnd);

  const backRamp = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 0.6, 5.5),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.5 })
  );
  backRamp.position.set(tunnelStartX + 1.8, b1Y + 0.15, tunnelCenterZ);
  const backTag = createNameplateSprite("⬆️ 返回皇家城堡大廳（按 E 上樓）", "#38bdf8", 0, 0);
  backTag.scale.set(3.8, 0.72, 1);
  backTag.position.set(tunnelStartX + 1.8, b1Y + 2.8, tunnelCenterZ);
  worldGroup.add(backRamp, backTag);

  horrorStairs.push({
    fromFloor: -1,
    toFloor: 0,
    x: tunnelStartX + 1.8,
    y: b1Y,
    z: tunnelCenterZ,
    destX: 33.5,
    destY: 0,
    destZ: stairEntryZ,
    radius: 3.0,
    label: "⬆️ 返回皇家城堡大廳"
  });

  const signPositions = [
    { x: 53, z: tunnelCenterZ - 2.6, text: "⚠️ B1 危險警告：地下一樓怨氣聚集，請勿大意！" },
    { x: 66, z: tunnelCenterZ + 2.6, text: "⚠️ 嚴重警告：前方老宅每層都要找到當層全部物品才能往下走！" },
    { x: 79, z: tunnelCenterZ - 2.6, text: "☠️ 最後警告：推開盡頭鐵門即進入【三層樓恐怖老宅】！" }
  ];

  for (let tx = 49; tx <= 87; tx += 9.5) {
    const ribL = new THREE.Mesh(new THREE.BoxGeometry(0.55, tunnelH, 0.55), rustIronMat);
    ribL.position.set(tx, b1Y + tunnelH / 2, tunnelCenterZ - tunnelHalfW + 0.4);
    const ribR = ribL.clone();
    ribR.position.z = tunnelCenterZ + tunnelHalfW - 0.4;
    const ribTop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, tunnelHalfW * 2), rustIronMat);
    ribTop.position.set(tx, b1Y + tunnelH - 0.3, tunnelCenterZ);

    const torchMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const torch = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), torchMat);
    torch.position.set(tx, b1Y + 3.3, tunnelCenterZ - tunnelHalfW + 0.85);
    const tLight = new THREE.PointLight(0xea580c, 1.35, 14);
    tLight.position.set(tx, b1Y + 3.3, tunnelCenterZ - tunnelHalfW + 1.2);
    flickeringLights.push({ light: tLight, mat: torchMat, seed: tx });

    worldGroup.add(ribL, ribR, ribTop, torch, tLight);
  }

  signPositions.forEach((sp) => {
    const signGroup = new THREE.Group();
    signGroup.position.set(sp.x, b1Y, sp.z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.3, 8), rustIronMat);
    post.position.y = 1.15;
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 1.8), dangerYellowMat);
    board.position.y = 2.1;
    const border = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 1.85), dangerRedMat);
    border.position.y = 2.55;
    const tag = createNameplateSprite(sp.text, "#ef4444", 0, 0);
    tag.scale.set(4.5, 0.78, 1);
    tag.position.y = 3.35;
    signGroup.add(post, board, border, tag);
    worldGroup.add(signGroup);
  });

  buildDoubleCastleDoor({
    mapId: 99,
    x: tunnelEndX - 1.5,
    y: b1Y,
    z: tunnelCenterZ,
    rotY: -Math.PI / 2,
    color: 0xdc2626,
    label: "💀 恐怖遊戲：三層樓詛咒老宅（按 E 開門並走入）",
    isHorrorDoor: true
  });

  spawnPos = { x: 0, z: 24 };
  playerGroup.position.set(spawnPos.x, 0, spawnPos.z);
  camera.position.set(spawnPos.x, 2.45, spawnPos.z + 5.4);
  controls.target.set(spawnPos.x, 1.55, spawnPos.z);
  controls.update();

  document.getElementById("currentMapBadge").textContent = "GRAND ROYAL CASTLE & B1";
  document.getElementById("currentMapTitle").textContent = "星穹皇家大廳＆B1 恐怖地下通道";
  document.getElementById("feedMapTag").textContent = "城堡大廳";
  document.getElementById("leftPanelTitle").textContent = "🏰 大廳與 B1 地下道導覽";
  document.getElementById("lobbyGuideBox").style.display = "block";
  document.getElementById("worldObjectiveBox").style.display = "none";
  document.getElementById("returnLobbyBtn").style.display = "none";
  document.getElementById("relicStatPill").style.display = "none";
  document.getElementById("deathStatPill").style.display = "none";

  rebuild3DStones();
  renderMessageFeed();
  syncMyPresence();
}

// ==========================================
// 9. 三大探索世界布景、特色擺設與隱藏機關
// ==========================================
function createMazeChristmasTree(x, z, scale = 1.0, isSecretHealTree = false) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3f1d0b, roughness: 0.9 });
  const pineMat = new THREE.MeshStandardMaterial({
    color: isSecretHealTree ? 0x166534 : 0x14532d,
    roughness: 0.72
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.55
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: isSecretHealTree ? 0xeab308 : 0xca8a04,
    emissiveIntensity: isSecretHealTree ? 1.15 : 0.7
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.75
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.48, 1.35, 12), trunkMat);
  trunk.position.y = 0.675;
  tree.add(trunk);

  const tiers = [
    { r: 2.35, h: 2.15, y: 2.05 },
    { r: 1.92, h: 1.95, y: 3.45 },
    { r: 1.5, h: 1.75, y: 4.72 },
    { r: 1.08, h: 1.5, y: 5.85 },
    { r: 0.64, h: 1.3, y: 6.8 }
  ];

  tiers.forEach((tier, tIdx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 16), pineMat);
    cone.position.y = tier.y;
    tree.add(cone);

    const bulbMat = tIdx % 3 === 0 ? redMat : tIdx % 3 === 1 ? cyanMat : goldMat;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + tIdx * 0.5;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bulbMat);
      bulb.position.set(
        Math.cos(a) * (tier.r * 0.76),
        tier.y - tier.h * 0.24,
        Math.sin(a) * (tier.r * 0.76)
      );
      tree.add(bulb);
    }
  });

  const topStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), goldMat);
  topStar.position.y = 7.75;
  tree.add(topStar);

  if (isSecretHealTree) {
    const secretGlow = new THREE.PointLight(0x34d399, 2.2, 10);
    secretGlow.position.set(0, 1.4, 1.4);
    const doorSeam = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.2, 0.2),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.75 })
    );
    doorSeam.position.set(0, 1.1, 1.25);
    const tag = createNameplateSprite("🌲 隱藏補血樹（靠近按 E 進入補血房間）", "#34d399", 0, 0);
    tag.scale.set(3.8, 0.65, 1);
    tag.position.set(0, 8.5, 0);
    tree.add(secretGlow, doorSeam, tag);
  }

  worldGroup.add(tree);
  return tree;
}

function createSnowVillageCottage(x, z, rotY = 0) {
  const house = new THREE.Group();
  house.position.set(x, 0, z);
  house.rotation.y = rotY;

  const logMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 });
  const snowRoofMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.55 });
  const warmWinMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.0, 3.8), logMat);
  body.position.y = 1.5;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.45, 2.2, 4), snowRoofMat);
  roof.position.y = 4.05;
  roof.rotation.y = Math.PI / 4;

  [-1.05, 1.05].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.14), warmWinMat);
    win.position.set(wx, 1.65, 1.92);
    house.add(win);
  });

  house.add(body, roof);
  worldGroup.add(house);
}

function createSnowStreetLamp(x, z) {
  const lamp = new THREE.Group();
  lamp.position.set(x, 0, z);

  const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.2, 10), postMat);
  pole.position.y = 2.1;
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), bulbMat);
  globe.position.y = 4.35;
  const pLight = new THREE.PointLight(0xfde68a, 1.4, 14);
  pLight.position.set(0, 4.35, 0);

  lamp.add(pole, globe, pLight);
  worldGroup.add(lamp);
}

function buildChristmasHealRoom(rx = 0, rz = -48) {
  const roomGroup = new THREE.Group();
  roomGroup.position.set(rx, 0, rz);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x134e4a, roughness: 0.65 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xecfdf5, roughness: 0.45 });
  const healGlowMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.75 });

  const roomFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 10), floorMat);
  roomFloor.position.y = -0.2;
  const wN = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 0.6), wallMat);
  wN.position.set(0, 2.5, -5);
  const wW = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5, 10), wallMat);
  wW.position.set(-5, 2.5, 0);
  const wE = wW.clone();
  wE.position.x = 5;
  const wS = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 0.6), wallMat);
  wS.position.set(0, 2.5, 5);

  const healPool = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.25, 24), healGlowMat);
  healPool.position.y = 0.12;
  const healLight = new THREE.PointLight(0x34d399, 3.0, 16);
  healLight.position.y = 2.6;

  const roomTag = createNameplateSprite("💚 聖誕聖泉補血房間（踏入自動補血，按 E 離開）", "#34d399", 0, 0);
  roomTag.scale.set(4.4, 0.72, 1);
  roomTag.position.set(0, 4.1, 0);

  roomGroup.add(roomFloor, wN, wW, wE, wS, healPool, healLight, roomTag);
  worldGroup.add(roomGroup);

  christmasHealRoomZone = {
    x: rx,
    z: rz,
    healRadius: 2.6,
    exitRadius: 3.4,
    used: false
  };
}

function createChristmasWarpDoorToTarget(x, z, labelText) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const archMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    metalness: 0.6,
    roughness: 0.25
  });
  const portalMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide
  });

  const frame = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.16, 12, 28), archMat);
  frame.position.y = 1.65;
  const inner = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), portalMat);
  inner.position.y = 1.65;

  const tag = createNameplateSprite(labelText, "#7dd3fc", 0, 0);
  tag.scale.set(3.8, 0.64, 1);
  tag.position.y = 3.45;

  g.add(frame, inner, tag);
  worldGroup.add(g);

  return {
    x,
    z,
    radius: 2.3,
    mesh: g,
    inner
  };
}

function createRollingSnowball(x, z, vx, vz) {
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.05
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.78, 18, 18), snowMat);
  ball.position.set(x, 0.78, z);
  worldGroup.add(ball);

  return {
    x,
    z,
    vx,
    vz,
    radius: 0.78,
    hitCooldown: 0,
    mesh: ball
  };
}

function getNextUnfoundRelicTarget() {
  const nextRelic = relicMeshes.find((r) => !r.found);
  if (nextRelic) {
    return { x: nextRelic.x, z: nextRelic.z + 1.8, name: nextRelic.name };
  }
  if (portalMesh && portalMesh.userData) {
    return { x: portalMesh.userData.x, z: portalMesh.userData.z + 1.8, name: "出口傳送門" };
  }
  return { x: spawnPos.x, z: spawnPos.z, name: "起點" };
}

function buildChristmasMazeDecor(totalSize, treeWallSpots) {
  const nightDome = new THREE.Mesh(
    new THREE.BoxGeometry(totalSize + 18, 0.4, totalSize + 18),
    new THREE.MeshBasicMaterial({ color: 0x061021 })
  );
  nightDome.position.y = 14.5;
  worldGroup.add(nightDome);

  const snowCount = 550;
  const snowPositions = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * totalSize;
    snowPositions[i * 3 + 1] = Math.random() * 14;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * totalSize;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
  snowParticles = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: 0xf8fafc, size: 0.24, transparent: true, opacity: 0.85 })
  );
  worldGroup.add(snowParticles);

  rollingSnowballs = [];
  christmasHealTrees = [];
  christmasHealRoomZone = null;
  christmasWarpDoors = [];

  treeWallSpots.forEach((sp, idx) => {
    const isHealTree = idx === 4 || idx === 18 || idx === 32;
    const tMesh = createMazeChristmasTree(sp.x, sp.z, 1.04, isHealTree);
    if (isHealTree) {
      christmasHealTrees.push({
        x: sp.x,
        z: sp.z,
        unlocked: false,
        interactRadius: 3.2,
        mesh: tMesh
      });
    }
  });

  const halfEdge = totalSize / 2 + 3.2;
  createSnowVillageCottage(-halfEdge + 3, -halfEdge + 4, Math.PI / 4);
  createSnowVillageCottage(halfEdge - 3, -halfEdge + 4, -Math.PI / 4);
  createSnowVillageCottage(-halfEdge + 3, halfEdge - 4, (Math.PI * 3) / 4);
  createSnowVillageCottage(halfEdge - 3, halfEdge - 4, (-Math.PI * 3) / 4);

  for (let p = -totalSize / 2 + 6; p <= totalSize / 2 - 6; p += 13.5) {
    createSnowStreetLamp(p, -totalSize / 2 - 1.6);
    createSnowStreetLamp(p, totalSize / 2 + 1.6);
  }

  buildChristmasHealRoom(0, -totalSize / 2 - 9);

  const warpSpot1 = gridToWorld(3, 3, MAPS[0].grid.length);
  const warpSpot2 = gridToWorld(11, 1, MAPS[0].grid.length);
  christmasWarpDoors.push(
    createChristmasWarpDoorToTarget(warpSpot1.x, warpSpot1.z, "🚪 隱藏傳送門 → 前往目標物"),
    createChristmasWarpDoorToTarget(warpSpot2.x, warpSpot2.z, "🚪 隱藏傳送門 → 前往目標物")
  );

  const sb1 = gridToWorld(1, 5, MAPS[0].grid.length);
  const sb2 = gridToWorld(7, 5, MAPS[0].grid.length);
  const sb3 = gridToWorld(9, 9, MAPS[0].grid.length);
  rollingSnowballs.push(
    createRollingSnowball(sb1.x, sb1.z, 3.6, 0),
    createRollingSnowball(sb2.x, sb2.z, 0, 3.4),
    createRollingSnowball(sb3.x, sb3.z, -3.5, 0)
  );
}

function createThemeHealRoom(rx, rz, theme = "banquet") {
  const roomGroup = new THREE.Group();
  roomGroup.position.set(rx, 0, rz);

  const isBanquet = theme === "banquet";
  const wallMat = new THREE.MeshStandardMaterial({
    color: isBanquet ? 0x4c2d12 : 0x0f4c5c,
    roughness: 0.65
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: isBanquet ? 0x2a180a : 0x0b2530,
    roughness: 0.45
  });
  const healPoolMat = new THREE.MeshBasicMaterial({
    color: isBanquet ? 0xf43f5e : 0x34d399,
    transparent: true,
    opacity: 0.78
  });

  const roomFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 10), floorMat);
  roomFloor.position.y = -0.2;
  const wN = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 0.6), wallMat);
  wN.position.set(0, 2.5, -5);
  const wW = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5, 10), wallMat);
  wW.position.set(-5, 2.5, 0);
  const wE = wW.clone();
  wE.position.x = 5;
  const wS = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 0.6), wallMat);
  wS.position.set(0, 2.5, 5);

  const healPool = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.25, 24), healPoolMat);
  healPool.position.y = 0.12;
  const healLight = new THREE.PointLight(isBanquet ? 0xfb7185 : 0x34d399, 3.0, 16);
  healLight.position.y = 2.6;

  const titleText = isBanquet
    ? "🍷 午夜宴會補血室（踏入自動補血，按 E 離開）"
    : "🩺 病院急救補血室（踏入自動補血，按 E 離開）";
  const roomTag = createNameplateSprite(titleText, isBanquet ? "#fda4af" : "#34d399", 0, 0);
  roomTag.scale.set(4.5, 0.72, 1);
  roomTag.position.set(0, 4.1, 0);

  roomGroup.add(roomFloor, wN, wW, wE, wS, healPool, healLight, roomTag);
  worldGroup.add(roomGroup);

  themeHealRoomZone = {
    x: rx,
    z: rz,
    healRadius: 2.6,
    exitRadius: 3.4,
    used: false
  };
}

function createSecretRoomDoorMarker(x, z, labelText, colorHex) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const frameMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.7,
    metalness: 0.65,
    roughness: 0.25
  });
  const doorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 2.8, 0.25),
    new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      emissive: colorHex,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.85
    })
  );
  doorPanel.position.y = 1.4;

  const topArch = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.35), frameMat);
  topArch.position.y = 2.85;

  const tag = createNameplateSprite(labelText, "#fde047", 0, 0);
  tag.scale.set(3.9, 0.65, 1);
  tag.position.y = 3.55;

  g.add(doorPanel, topArch, tag);
  worldGroup.add(g);
}

function buildBanquetMazeDecor(totalSize, openSpots) {
  themeSecretEntrances = [];
  themeHealRoomZone = null;

  const gridLen = MAPS[1].grid.length;
  const halfSize = totalSize / 2;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b2312, roughness: 0.55, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.86, roughness: 0.18 });
  const marbleLightMat = new THREE.MeshStandardMaterial({ color: 0xd6c7a8, roughness: 0.28, metalness: 0.15 });
  const marbleDarkMat = new THREE.MeshStandardMaterial({ color: 0x291a10, roughness: 0.32, metalness: 0.2 });
  const tableMat = new THREE.MeshStandardMaterial({ color: 0x5c2614, roughness: 0.45 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const checkerCount = 16;
  const cellW = totalSize / checkerCount;
  for (let ix = 0; ix < checkerCount; ix++) {
    for (let iz = 0; iz < checkerCount; iz++) {
      const tile = new THREE.Mesh(
        new THREE.BoxGeometry(cellW * 0.99, 0.03, cellW * 0.99),
        (ix + iz) % 2 === 0 ? marbleLightMat : marbleDarkMat
      );
      tile.position.set(
        -halfSize + (ix + 0.5) * cellW,
        0.015,
        -halfSize + (iz + 0.5) * cellW
      );
      worldGroup.add(tile);
    }
  }

  const wallNorth = new THREE.Mesh(new THREE.BoxGeometry(totalSize + 1.2, 6.2, 0.8), wallMat);
  wallNorth.position.set(0, 3.1, -halfSize - 0.3);
  const wallSouth = wallNorth.clone();
  wallSouth.position.z = halfSize + 0.3;
  const wallWest = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6.2, totalSize + 1.2), wallMat);
  wallWest.position.set(-halfSize - 0.3, 3.1, 0);
  const wallEast = wallWest.clone();
  wallEast.position.x = halfSize + 0.3;
  worldGroup.add(wallNorth, wallSouth, wallWest, wallEast);

  for (let p = -halfSize + 6; p <= halfSize - 6; p += 8.5) {
    const artN = createAnimatedHarryPotterPainting(Math.abs(Math.round(p)) % 3);
    artN.position.set(p, 2.75, -halfSize + 0.15);
    worldGroup.add(artN);

    const artS = createAnimatedHarryPotterPainting((Math.abs(Math.round(p)) + 1) % 3);
    artS.position.set(p, 2.75, halfSize - 0.15);
    artS.rotation.y = Math.PI;
    worldGroup.add(artS);

    const artW = createAnimatedHarryPotterPainting((Math.abs(Math.round(p)) + 2) % 3);
    artW.position.set(-halfSize + 0.15, 2.75, p);
    artW.rotation.y = Math.PI / 2;
    worldGroup.add(artW);

    const artE = createAnimatedHarryPotterPainting((Math.abs(Math.round(p)) + 1) % 3);
    artE.position.set(halfSize - 0.15, 2.75, p);
    artE.rotation.y = -Math.PI / 2;
    worldGroup.add(artE);
  }

  openSpots.slice(0, 12).forEach((sp, idx) => {
    const prop = new THREE.Group();
    const edgeOffset = idx % 2 === 0 ? -1.55 : 1.55;
    prop.position.set(sp.x + edgeOffset * 0.45, 0, sp.z + (idx % 3 === 0 ? -1.1 : 1.1));

    const table = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.88, 0.85), tableMat);
    table.position.y = 0.44;
    const goldRunner = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.04, 0.42), goldMat);
    goldRunner.position.y = 0.89;

    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.45, 10), goldMat);
    candle.position.set(0, 1.12, 0);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), flameMat);
    flame.position.set(0, 1.4, 0);

    prop.add(table, goldRunner, candle, flame);
    if (idx % 3 === 0) {
      const pLight = new THREE.PointLight(0xfde68a, 1.5, 15);
      pLight.position.set(0, 3.6, 0);
      prop.add(pLight);
    }
    worldGroup.add(prop);
  });

  const roomX = 0;
  const roomZ = -halfSize - 9;
  createThemeHealRoom(roomX, roomZ, "banquet");

  const doorSpot1 = gridToWorld(3, 3, gridLen);
  const doorSpot2 = gridToWorld(11, 3, gridLen);
  createSecretRoomDoorMarker(doorSpot1.x, doorSpot1.z, "🚪 宴會廳隱藏暗門（按 E 進補血室）", 0xf43f5e);
  createSecretRoomDoorMarker(doorSpot2.x, doorSpot2.z, "🚪 宴會廳隱藏暗門（按 E 進補血室）", 0xf43f5e);

  themeSecretEntrances.push(
    { x: doorSpot1.x, z: doorSpot1.z, radius: 2.6, roomX, roomZ },
    { x: doorSpot2.x, z: doorSpot2.z, radius: 2.6, roomX, roomZ }
  );
}

function buildHospitalMazeDecor(totalSize, openSpots) {
  themeSecretEntrances = [];
  themeHealRoomZone = null;

  const gridLen = MAPS[2].grid.length;
  const halfSize = totalSize / 2;
  const hospWallMat = new THREE.MeshStandardMaterial({ color: 0x164e63, roughness: 0.65 });
  const curtainMat = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    roughness: 0.78,
    side: THREE.DoubleSide
  });
  const tileStripeMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });
  const bedMetalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.65, roughness: 0.35 });
  const sheetMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.75 });
  const tankMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x047857,
    emissiveIntensity: 0.8,
    transparent: true,
    opacity: 0.65
  });
  const alarmMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const floorGrid = new THREE.GridHelper(totalSize, gridLen, 0x2dd4bf, 0x1e4d5c);
  floorGrid.position.y = 0.015;
  worldGroup.add(floorGrid);

  const corrStripeX = new THREE.Mesh(new THREE.BoxGeometry(totalSize - 4, 0.03, 0.45), tileStripeMat);
  corrStripeX.position.set(0, 0.02, 0);
  const corrStripeZ = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, totalSize - 4), tileStripeMat);
  corrStripeZ.position.set(0, 0.02, 0);
  worldGroup.add(corrStripeX, corrStripeZ);

  const wallNorth = new THREE.Mesh(new THREE.BoxGeometry(totalSize + 1.2, 5.6, 0.8), hospWallMat);
  wallNorth.position.set(0, 2.8, -halfSize - 0.3);
  const wallSouth = wallNorth.clone();
  wallSouth.position.z = halfSize + 0.3;
  const wallWest = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5.6, totalSize + 1.2), hospWallMat);
  wallWest.position.set(-halfSize - 0.3, 2.8, 0);
  const wallEast = wallWest.clone();
  wallEast.position.x = halfSize + 0.3;
  worldGroup.add(wallNorth, wallSouth, wallWest, wallEast);

  openSpots.slice(0, 12).forEach((sp, idx) => {
    const prop = new THREE.Group();
    const sideSign = idx % 2 === 0 ? -1 : 1;
    prop.position.set(sp.x + sideSign * 1.35, 0, sp.z + sideSign * 0.9);

    if (idx % 2 === 0) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.58, 1.9), bedMetalMat);
      bed.position.y = 0.29;
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.18, 1.75), sheetMat);
      mattress.position.y = 0.65;
      const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 1.8), curtainMat);
      curtain.position.set(sideSign * 0.65, 1.3, 0);
      prop.add(bed, mattress, curtain);
    } else {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.28, 16), bedMetalMat);
      base.position.y = 0.14;
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.8, 16), tankMat);
      tank.position.y = 1.18;
      prop.add(base, tank);
    }

    if (idx % 3 === 0) {
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), alarmMat);
      beacon.position.set(0, 3.5, 0);
      const redLight = new THREE.PointLight(0xef4444, 1.35, 14);
      redLight.position.set(0, 3.5, 0);
      flickeringLights.push({ light: redLight, mat: alarmMat, seed: idx * 9 + 5 });
      prop.add(beacon, redLight);
    }

    worldGroup.add(prop);
  });

  const roomX = 0;
  const roomZ = -halfSize - 9;
  createThemeHealRoom(roomX, roomZ, "hospital");

  const doorSpot1 = gridToWorld(3, 5, gridLen);
  const doorSpot2 = gridToWorld(11, 5, gridLen);
  createSecretRoomDoorMarker(doorSpot1.x, doorSpot1.z, "🚪 病院隱藏暗門（按 E 進急救室）", 0x34d399);
  createSecretRoomDoorMarker(doorSpot2.x, doorSpot2.z, "🚪 病院隱藏暗門（按 E 進急救室）", 0x34d399);

  themeSecretEntrances.push(
    { x: doorSpot1.x, z: doorSpot1.z, radius: 2.6, roomX, roomZ },
    { x: doorSpot2.x, z: doorSpot2.z, radius: 2.6, roomX, roomZ }
  );
}

function createSecretDoorMesh(pos, rewardKind) {
  const g = new THREE.Group();
  g.position.set(pos.x, 0, pos.z);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    emissive: 0x4c1d95,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.72,
    roughness: 0.4
  });
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE * 0.9, 4.6, TILE_SIZE * 0.9), wallMat);
  doorPanel.position.y = 2.3;

  const chestMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.7, 0.75),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.85 })
  );
  chestMesh.position.y = 0.45;

  const labelText = rewardKind === "heal" ? "🚪 隱藏暗門・聖泉密室" : "🚪 隱藏暗門・秘寶箱";
  const tag = createNameplateSprite(labelText, "#c084fc", 0, 0);
  tag.scale.set(3.2, 0.58, 1);
  tag.position.y = 5.1;

  g.add(doorPanel, chestMesh, tag);
  worldGroup.add(g);

  return {
    x: pos.x,
    z: pos.z,
    radius: 4.2,
    rewardKind,
    opened: false,
    claimed: false,
    mesh: g,
    doorPanel,
    chestMesh,
    tag
  };
}

function createSecretTeleporterMesh(pos, targetPos, labelText, colorHex = 0x38bdf8) {
  const g = new THREE.Group();
  g.position.set(pos.x, 0, pos.z);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.65, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.75 })
  );
  pad.position.y = 0.07;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.08, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.18;

  const tag = createNameplateSprite(labelText, "#7dd3fc", 0, 0);
  tag.scale.set(3.4, 0.58, 1);
  tag.position.y = 2.1;

  g.add(pad, ring, tag);
  worldGroup.add(g);

  return {
    x: pos.x,
    z: pos.z,
    destX: targetPos.x,
    destZ: targetPos.z,
    radius: 1.45,
    mesh: g,
    ring
  };
}

function openSecretDoor(sd) {
  if (!sd) return;
  const box = document.getElementById("nearbyRuneBox");

  if (!sd.opened) {
    sd.opened = true;
    sd.doorPanel.visible = false;
    spawnJumpShockwave({ x: sd.x, y: 0, z: sd.z }, 0xc084fc);
  }

  if (!sd.claimed) {
    sd.claimed = true;
    sd.chestMesh.visible = false;
    sd.tag.visible = false;
    playPickupSound(true);

    if (sd.rewardKind === "heal") {
      playerHp = Math.min(MAX_HP, playerHp + 1);
      updatePlayerHpUI();
      if (box) {
        box.innerHTML = `<strong style="color:#34d399;">✨ 推開隱藏暗門發現聖泉！</strong><p>恢復 1 格生命值（目前 ${playerHp} / ${MAX_HP}）！</p>`;
      }
    } else {
      ultCooldownRemaining = 0;
      updateUltCooldownUI();
      if (box) {
        box.innerHTML = `<strong style="color:#fde047;">🎁 推開隱藏暗門獲得秘寶！</strong><p>大絕招冷卻立即重置，快按 <strong>[Q]</strong> 施放！</p>`;
      }
    }
  }
}

function enterWorldMap(mapIdx) {
  const mapCfg = MAPS[mapIdx] || MAPS[0];
  clearCurrentWorld();
  while (remotePlayersGroup.children.length > 0) {
    remotePlayersGroup.remove(remotePlayersGroup.children[0]);
  }
  currentMode = "world";
  syncMyPresence();
  selectedMapIdx = mapCfg.id;

  scene.background = new THREE.Color(mapCfg.bgColor);
  scene.fog = new THREE.FogExp2(mapCfg.bgColor, mapCfg.fogDensity);
  ambientLight.color.setHex(0xdbeafe);
  ambientLight.intensity = 0.9;
  dirLight.intensity = 1.1;
  lanternLight.intensity = ROLES[selectedRoleIdx].lanternIntensity;

  const grid = mapCfg.grid;
  const rows = grid.length;
  const cols = grid[0].length;
  const totalSize = rows * TILE_SIZE;

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(totalSize, 0.4, totalSize),
    new THREE.MeshStandardMaterial({ color: mapCfg.floorColor, roughness: 0.72 })
  );
  floor.position.y = -0.2;
  worldGroup.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    color: mapCfg.decorType === "banquet" ? 0x5c3618 : 0x164e63,
    roughness: 0.72
  });

  const monsterSpots = [];
  const secretDoorSpots = [];
  const teleporterSpots = [];
  const decorCandidateSpots = [];
  const christmasTreeSpots = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      const pos = gridToWorld(r, c, rows);
      if (cell === 1) {
        wallBoxes.push({
          minX: pos.x - TILE_SIZE / 2,
          maxX: pos.x + TILE_SIZE / 2,
          minZ: pos.z - TILE_SIZE / 2,
          maxZ: pos.z + TILE_SIZE / 2
        });
        if (mapCfg.decorType === "christmas") {
          christmasTreeSpots.push(pos);
        } else {
          const wMesh = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 5.2, TILE_SIZE), wallMat);
          wMesh.position.set(pos.x, 2.6, pos.z);
          worldGroup.add(wMesh);
        }
      } else if (cell === 2 || cell === 3) {
        const trapMesh = new THREE.Mesh(
          new THREE.CircleGeometry(1.4, 20),
          new THREE.MeshBasicMaterial({
            color: cell === 2 ? 0xef4444 : 0x38bdf8,
            transparent: true,
            opacity: 0.65
          })
        );
        trapMesh.rotation.x = -Math.PI / 2;
        trapMesh.position.set(pos.x, 0.03, pos.z);
        worldGroup.add(trapMesh);
        trapList.push({ typeKey: cell, x: pos.x, z: pos.z, radius: 1.35 });
      } else if (cell === 5) {
        monsterSpots.push(pos);
      } else if (cell === 6) {
        secretDoorSpots.push({ r, c, pos });
      } else if (cell === 7) {
        teleporterSpots.push({ r, c, pos });
      } else if (cell === 9) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.5, 0.14, 10, 28),
          new THREE.MeshBasicMaterial({ color: 0xfacc15 })
        );
        ring.position.set(pos.x, 1.8, pos.z);
        ring.userData = { x: pos.x, z: pos.z };
        portalMesh = ring;
        worldGroup.add(ring);
      } else if (cell === 0 && !(r <= 2 && c <= 2)) {
        const nearRelic = mapCfg.relics.some((rel) => Math.abs(rel.r - r) <= 1 && Math.abs(rel.c - c) <= 1);
        const nearExit = r >= 12 && c >= 12;
        const nearSecret =
          secretDoorSpots.some((sd) => Math.abs(sd.r - r) <= 1 && Math.abs(sd.c - c) <= 1) ||
          teleporterSpots.some((tp) => Math.abs(tp.r - r) <= 1 && Math.abs(tp.c - c) <= 1);
        if (!nearRelic && !nearExit && !nearSecret) {
          decorCandidateSpots.push(pos);
        }
      }
    }
  }

  secretDoorSpots.forEach((sd, idx) => {
    secretDoors.push(createSecretDoorMesh(sd.pos, idx % 2 === 0 ? "heal" : "ult"));
  });

  if (teleporterSpots.length > 0) {
    const primaryTp = teleporterSpots[0];
    const targetCell =
      mapCfg.id === 0
        ? gridToWorld(1, 12, rows)
        : mapCfg.id === 1
          ? gridToWorld(1, 12, rows)
          : gridToWorld(3, 12, rows);
    secretTeleporters.push(
      createSecretTeleporterMesh(primaryTp.pos, targetCell, "🌀 秘密傳送陣 → 秘寶通道", 0x38bdf8),
      createSecretTeleporterMesh(targetCell, primaryTp.pos, "🌀 返回傳送陣", 0xf472b6)
    );
  }

  if (mapCfg.decorType === "christmas") {
    buildChristmasMazeDecor(totalSize, christmasTreeSpots);
  } else if (mapCfg.decorType === "banquet") {
    buildBanquetMazeDecor(totalSize, decorCandidateSpots);
  } else {
    buildHospitalMazeDecor(totalSize, decorCandidateSpots);
  }

  monsterSpots.forEach((mp, i) => {
    worldMonsters.push(createUniqueMonster(mapCfg.decorType, mp.x, mp.z, `${mapCfg.monsterName} #${i + 1}`));
  });

  const listEl = document.getElementById("relicList");
  if (listEl) listEl.innerHTML = "";
  mapCfg.relics.forEach((rel, idx) => {
    const pos = gridToWorld(rel.r, rel.c, rows);
    const mesh = createPhysicalRelicMesh(rel.kind, rel.color);
    mesh.position.set(pos.x, 1.35, pos.z);
    worldGroup.add(mesh);
    relicMeshes.push({ id: idx, name: rel.name, found: false, mesh, x: pos.x, y: 0, z: pos.z });
    if (listEl) {
      const li = document.createElement("li");
      li.id = `relic-${idx}`;
      li.textContent = `${rel.name} — 未尋獲`;
      listEl.appendChild(li);
    }
  });
  document.getElementById("relicCount").textContent = `0 / ${mapCfg.relics.length}`;

  const startPt = gridToWorld(1, 1, rows);
  spawnPos = { x: startPt.x, z: startPt.z };
  playerHp = MAX_HP;
  invulnTimer = 0;
  updatePlayerHpUI();

  playerGroup.position.set(spawnPos.x, 0, spawnPos.z);
  camera.position.set(spawnPos.x, 2.45, spawnPos.z + 5.2);
  controls.target.set(spawnPos.x, 1.55, spawnPos.z);
  controls.update();

  document.getElementById("currentMapBadge").textContent = mapCfg.badge;
  document.getElementById("currentMapTitle").textContent = mapCfg.name;
  document.getElementById("feedMapTag").textContent = mapCfg.name;
  document.getElementById("leftPanelTitle").textContent = "🧭 聖物探索目標";
  document.getElementById("lobbyGuideBox").style.display = "none";
  document.getElementById("worldObjectiveBox").style.display = "block";
  document.getElementById("returnLobbyBtn").style.display = "inline-block";
  document.getElementById("relicStatPill").style.display = "inline-block";
  document.getElementById("deathStatPill").style.display = "inline-block";

  rebuild3DStones();
  renderMessageFeed();
  syncMyPresence();
}

// ==========================================
// 10. 獨立單人空間：【三層樓詛咒老宅】
// ==========================================
function enterHorrorMansion() {
  clearCurrentWorld();
  currentMode = "horror";
  selectedMapIdx = 99;

  while (remotePlayersGroup.children.length > 0) {
    remotePlayersGroup.remove(remotePlayersGroup.children[0]);
  }

  scene.background = new THREE.Color(0x050307);
  scene.fog = new THREE.FogExp2(0x050307, 0.03);
  ambientLight.color.setHex(0x334155);
  ambientLight.intensity = 0.25;
  dirLight.intensity = 0.22;
  lanternLight.intensity = 0.45;

  const FLOOR_HEIGHT = 6.8;
  const HOUSE_W = 42;
  const HOUSE_D = 42;
  const halfW = HOUSE_W / 2;
  const halfD = HOUSE_D / 2;

  const oldWoodMat = new THREE.MeshStandardMaterial({ color: 0x291a12, roughness: 0.88 });
  const wallpaperMat = new THREE.MeshStandardMaterial({ color: 0x1f2421, roughness: 0.92 });
  const bloodWallMat = new THREE.MeshStandardMaterial({ color: 0x3b0d14, roughness: 0.85 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, roughness: 0.95 });
  const furnitureMat = new THREE.MeshStandardMaterial({ color: 0x2b180e, roughness: 0.78 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.65, roughness: 0.45 });
  const oldGoldMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.7, roughness: 0.35 });
  const tatteredSheetMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.95 });
  const coffinMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.75 });
  const bloodDecalMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });

  function addPropBox(floorIdx, x, z, w, h, d, mat, solid = true) {
    const fy = floorIdx * FLOOR_HEIGHT;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, fy + h / 2, z);
    worldGroup.add(mesh);
    if (solid) {
      wallBoxes.push({
        floorIdx,
        minX: x - w / 2 - 0.15,
        maxX: x + w / 2 + 0.15,
        minZ: z - d / 2 - 0.15,
        maxZ: z + d / 2 + 0.15
      });
    }
    return mesh;
  }

  for (let floor = 0; floor < 3; floor++) {
    const fy = floor * FLOOR_HEIGHT;
    const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(HOUSE_W, 0.4, HOUSE_D), oldWoodMat);
    floorSlab.position.set(0, fy - 0.2, 0);
    worldGroup.add(floorSlab);

    const runner = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.04, HOUSE_D - 4), carpetMat);
    runner.position.set(0, fy + 0.02, 0);
    worldGroup.add(runner);

    const wN = new THREE.Mesh(new THREE.BoxGeometry(HOUSE_W, FLOOR_HEIGHT, 0.7), wallpaperMat);
    wN.position.set(0, fy + FLOOR_HEIGHT / 2, -halfD);
    const wW = new THREE.Mesh(new THREE.BoxGeometry(0.7, FLOOR_HEIGHT, HOUSE_D), wallpaperMat);
    wW.position.set(-halfW, fy + FLOOR_HEIGHT / 2, 0);
    const wE = wW.clone();
    wE.position.x = halfW;
    worldGroup.add(wN, wW, wE);

    if (floor === 0) {
      const wSL = new THREE.Mesh(new THREE.BoxGeometry(18, FLOOR_HEIGHT, 0.7), wallpaperMat);
      wSL.position.set(-12, fy + FLOOR_HEIGHT / 2, halfD);
      const wSR = wSL.clone();
      wSR.position.x = 12;
      worldGroup.add(wSL, wSR);
    } else {
      const wS = new THREE.Mesh(new THREE.BoxGeometry(HOUSE_W, FLOOR_HEIGHT, 0.7), wallpaperMat);
      wS.position.set(0, fy + FLOOR_HEIGHT / 2, halfD);
      worldGroup.add(wS);
    }

    [-7.5, 7.5].forEach((rx) => {
      [-14, -4, 6, 15].forEach((rz) => {
        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, FLOOR_HEIGHT, 4.6),
          floor === 1 ? bloodWallMat : wallpaperMat
        );
        seg.position.set(rx, fy + FLOOR_HEIGHT / 2, rz);
        worldGroup.add(seg);
        wallBoxes.push({
          floorIdx: floor,
          minX: rx - 0.5,
          maxX: rx + 0.5,
          minZ: rz - 2.3,
          maxZ: rz + 2.3
        });
      });

      const crossWall = new THREE.Mesh(new THREE.BoxGeometry(13.2, FLOOR_HEIGHT, 0.55), wallpaperMat);
      crossWall.position.set(rx > 0 ? 14.2 : -14.2, fy + FLOOR_HEIGHT / 2, 0);
      worldGroup.add(crossWall);
      wallBoxes.push({
        floorIdx: floor,
        minX: rx > 0 ? 7.6 : -20.8,
        maxX: rx > 0 ? 20.8 : -7.6,
        minZ: -0.5,
        maxZ: 0.5
      });
    });

    if (floor === 2) {
      addPropBox(2, -16.5, -13.5, 3.6, 0.75, 4.6, furnitureMat, true);
      addPropBox(2, -16.5, -13.3, 3.3, 0.25, 4.2, tatteredSheetMat, false);
      addPropBox(2, 17.5, -13.5, 1.4, 1.15, 3.4, furnitureMat, true);
      addPropBox(2, 18.0, -13.5, 0.16, 1.8, 1.5, darkIronMat, false);
      addPropBox(2, -18.5, 11.0, 1.3, 3.6, 4.4, furnitureMat, true);
      addPropBox(2, -11.5, 15.5, 1.6, 1.4, 1.6, coffinMat, true);
      addPropBox(2, 18.2, 6.5, 1.6, 3.8, 3.2, furnitureMat, true);
      const handPrint = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.95), bloodDecalMat);
      handPrint.position.set(20.4, fy + 2.6, 13.5);
      worldGroup.add(handPrint);
    } else if (floor === 1) {
      addPropBox(1, -15.5, -12.5, 1.8, 1.1, 3.6, coffinMat, true);
      const bloodPool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20), bloodDecalMat);
      bloodPool.rotation.x = -Math.PI / 2;
      bloodPool.position.set(-15.5, fy + 0.03, -12.5);
      worldGroup.add(bloodPool);
      addPropBox(1, 15.5, -12.0, 3.4, 1.1, 1.8, furnitureMat, true);
      addPropBox(1, -18.2, 6.5, 1.4, 3.8, 4.2, furnitureMat, true);
      addPropBox(1, -12.0, 14.5, 3.2, 1.0, 1.8, furnitureMat, true);
      addPropBox(1, 18.5, 12.0, 1.3, 4.2, 1.3, furnitureMat, true);
    } else {
      addPropBox(0, -14.5, -10.5, 2.6, 1.05, 7.6, furnitureMat, true);
      addPropBox(0, -14.5, -10.5, 2.2, 0.08, 7.2, carpetMat, false);
      [-12.5, -8.5].forEach((cz) => {
        const candleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.55, 10), oldGoldMat);
        candleBase.position.set(-14.5, fy + 1.35, cz);
        worldGroup.add(candleBase);
      });
      addPropBox(0, 18.6, -11.0, 1.6, 3.6, 4.4, coffinMat, true);
      addPropBox(0, -15.5, 11.5, 3.4, 1.35, 2.6, coffinMat, true);
      addPropBox(0, 18.2, 11.0, 1.5, 3.6, 3.8, furnitureMat, true);
    }

    [-14, 0, 14].forEach((lz) => {
      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bulbMat);
      bulb.position.set(0, fy + FLOOR_HEIGHT - 0.8, lz);
      const hLight = new THREE.PointLight(floor === 1 ? 0xf43f5e : 0xfde68a, 1.3, 20);
      hLight.position.set(0, fy + FLOOR_HEIGHT - 1.1, lz);
      worldGroup.add(bulb, hLight);
      flickeringLights.push({ light: hLight, mat: bulbMat, seed: floor * 10 + lz });
    });
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(HOUSE_W + 1, 0.6, HOUSE_D + 1), oldWoodMat);
  roof.position.set(0, 3 * FLOOR_HEIGHT + 0.3, 0);
  worldGroup.add(roof);

  const horrorItems = [
    { kind: "key", name: "🗝️ 3F 鏽蝕閣樓銅鑰", floor: 2, x: 14.5, z: 11.5, color: 0xfacc15 },
    { kind: "doll", name: "🪆 3F 裂臉瓷偶", floor: 2, x: -14.5, z: 11.5, color: 0xf472b6 },
    { kind: "goblet", name: "🕯️ 2F 驅魔聖銀燭台", floor: 1, x: -14.5, z: 11.0, color: 0xf43f5e },
    { kind: "grimoire", name: "📖 2F 血皮封印禁書", floor: 1, x: 14.5, z: -14.5, color: 0xc084fc },
    { kind: "box", name: "🧿 1F 封印古老懷錶", floor: 0, x: 14.5, z: -11.0, color: 0x38bdf8 },
    { kind: "mirror", name: "🪞 1F 碎裂通靈手鏡", floor: 0, x: -14.5, z: 6.5, color: 0x34d399 }
  ];

  const listEl = document.getElementById("relicList");
  if (listEl) listEl.innerHTML = "";

  horrorItems.forEach((rel, idx) => {
    const ry = rel.floor * FLOOR_HEIGHT + 1.35;
    const mesh = createPhysicalRelicMesh(rel.kind, rel.color);
    mesh.position.set(rel.x, ry, rel.z);
    worldGroup.add(mesh);
    relicMeshes.push({
      id: idx,
      floorIdx: rel.floor,
      name: rel.name,
      found: false,
      mesh,
      x: rel.x,
      y: rel.floor * FLOOR_HEIGHT,
      z: rel.z
    });

    if (listEl) {
      const li = document.createElement("li");
      li.id = `relic-${idx}`;
      li.textContent = `${rel.name} — 未尋獲`;
      listEl.appendChild(li);
    }
  });
  document.getElementById("relicCount").textContent = `0 / ${horrorItems.length}`;

  const stairDefs = [
    {
      fromFloor: 2,
      toFloor: 1,
      x: 0,
      z: -16.5,
      destX: 0,
      destZ: -12.5,
      requiresFloor: 2,
      label: "🪜 3F→2F 下行木梯（需集齊 3F 全部 2 件物品，按 E 下樓）"
    },
    {
      fromFloor: 1,
      toFloor: 2,
      x: 0,
      z: -17.2,
      destX: 0,
      destZ: -12.5,
      requiresFloor: null,
      label: "🪜 2F→3F 上行木梯（按 E 上樓）"
    },
    {
      fromFloor: 1,
      toFloor: 0,
      x: 0,
      z: 16.5,
      destX: 0,
      destZ: 12.0,
      requiresFloor: 1,
      label: "🪜 2F→1F 下行石梯（需集齊 2F 全部 2 件物品，按 E 下樓）"
    },
    {
      fromFloor: 0,
      toFloor: 1,
      x: 0,
      z: 16.5,
      destX: 0,
      destZ: 12.5,
      requiresFloor: null,
      label: "🪜 1F→2F 上行石梯（按 E 上樓）"
    }
  ];

  stairDefs.forEach((st) => {
    const sy = st.fromFloor * FLOOR_HEIGHT;
    const stairMesh = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.4, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 })
    );
    stairMesh.position.set(st.x, sy + 0.7, st.z);
    const tag = createNameplateSprite(st.label, "#facc15", 0, 0);
    tag.scale.set(4.8, 0.78, 1);
    tag.position.set(st.x, sy + 2.8, st.z);
    worldGroup.add(stairMesh, tag);

    horrorStairs.push({
      ...st,
      y: sy,
      destY: st.toFloor * FLOOR_HEIGHT,
      radius: 2.8
    });
  });

  const exitFrame = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 5.2, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, metalness: 0.5, roughness: 0.4 })
  );
  exitFrame.position.set(0, 2.6, halfD - 0.2);
  const exitTag = createNameplateSprite("🚪 老宅玄關大門（集齊三層全部 6 件物品後按 E 開門）", "#34d399", 0, 0);
  exitTag.scale.set(5.0, 0.82, 1);
  exitTag.position.set(0, 5.6, halfD - 0.6);
  worldGroup.add(exitFrame, exitTag);
  horrorExitDoor = { x: 0, y: 0, z: halfD - 1.2, radius: 3.0 };

  const batteryDefs = [
    { floor: 2, x: -12.0, z: -15.5, label: "🔋 3F 備用電池 (+45%)" },
    { floor: 1, x: 14.5, z: 14.5, label: "🔋 2F 備用電池 (+45%)" },
    { floor: 0, x: -11.5, z: -15.5, label: "🔋 1F 備用電池 (+45%)" }
  ];

  batteryDefs.forEach((bd, idx) => {
    const by = bd.floor * FLOOR_HEIGHT + 1.1;
    const bGroup = new THREE.Group();
    bGroup.position.set(bd.x, by, bd.z);
    const cell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.65, 14),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.9 })
    );
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 })
    );
    cap.position.y = 0.39;
    const tag = createNameplateSprite(bd.label, "#34d399", 0, 0);
    tag.scale.set(2.8, 0.52, 1);
    tag.position.y = 1.05;
    bGroup.add(cell, cap, tag);
    worldGroup.add(bGroup);

    horrorBatteries.push({
      id: idx,
      floor: bd.floor,
      x: bd.x,
      y: bd.floor * FLOOR_HEIGHT,
      z: bd.z,
      collected: false,
      mesh: bGroup
    });
  });

  worldMonsters.push(
    createHorrorGhost("sadako", 4.2, 2 * FLOOR_HEIGHT, 4.0, "3F 怨靈・白衣長髮女鬼", 2),
    createHorrorGhost("headless", -4.2, 1 * FLOOR_HEIGHT, -3.5, "2F 斷頭執刑者・燈籠鬼", 1),
    createHorrorGhost("bride", 4.0, 0 * FLOOR_HEIGHT, 3.5, "1F 血嫁衣・紅蓋頭新娘鬼", 0),
    createHorrorGhost("sadako", -11.5, 0 * FLOOR_HEIGHT, 8.5, "1F 琴房遊蕩女鬼", 0)
  );

  currentPlayerFloorY = 2 * FLOOR_HEIGHT;
  spawnPos = { x: -12.0, z: -7.5 };
  playerHp = MAX_HP;
  invulnTimer = 0;
  ultCooldownRemaining = 0;
  setFlashlightState(true);
  updatePlayerHpUI();
  updateUltCooldownUI();

  playerGroup.position.set(spawnPos.x, currentPlayerFloorY, spawnPos.z);
  camera.position.set(spawnPos.x, currentPlayerFloorY + 2.35, spawnPos.z + 4.8);
  controls.target.set(spawnPos.x, currentPlayerFloorY + 1.55, spawnPos.z);
  controls.update();

  velocityY = 0;
  isGrounded = true;
  slipTimer = 0;
  isDead = false;
  hasWon = false;

  document.getElementById("currentMapBadge").textContent = "CURSED 3-FLOOR MANSION (SOLO)";
  document.getElementById("currentMapTitle").textContent = "💀 三層樓詛咒老宅（獨立單人空間）";
  document.getElementById("feedMapTag").textContent = "恐怖老宅";
  document.getElementById("leftPanelTitle").textContent = "🕯️ 老宅逃脫目標";
  document.getElementById("lobbyGuideBox").style.display = "none";
  document.getElementById("worldObjectiveBox").style.display = "block";
  document.getElementById("returnLobbyBtn").style.display = "inline-block";
  document.getElementById("relicStatPill").style.display = "inline-block";
  document.getElementById("deathStatPill").style.display = "inline-block";

  rebuild3DStones();
  renderMessageFeed();
}

// ==========================================
// 11. 多人同步（玩家位置、即時 Emoji 表情與全服留言板）
// ==========================================
 function syncMyPresence() {
  if (!useCloud || !db || !gameStarted) return;
  const activeEmoji = Date.now() < myEmojiExpireAt ? myActiveEmoji : "";
  const pRef = refFn(db, `players/${myClientId}`);
  setFn(pRef, {
    name: playerName,
    roleIdx: selectedRoleIdx,
    mapId: -1,
    mode: currentMode,
    x: Number(playerGroup.position.x.toFixed(2)),
    z: Number(playerGroup.position.z.toFixed(2)),
    rotY: Number(playerGroup.rotation.y.toFixed(2)),
    emoji: activeEmoji,
    emojiUntil: myEmojiExpireAt,
    updatedAt: Date.now()
  });
  if (onDisconnectFn) onDisconnectFn(pRef).remove();
}

function renderRemotePlayers(playersObj) {
  while (remotePlayersGroup.children.length > 0) {
    remotePlayersGroup.remove(remotePlayersGroup.children[0]);
  }
  if (!playersObj || currentMode !== "lobby") return;

  const now = Date.now();
  Object.entries(playersObj).forEach(([uid, p]) => {
    if (uid === myClientId) return;
    if (p.mode !== "lobby") return;
    if ((p.mapId ?? -1) !== -1) return;
    if (now - (p.updatedAt || 0) > 25000) return;

    const role = ROLES[p.roleIdx] || ROLES[0];
    const rig = createAnimeCharacterRig(role, p.name || "旅人", role.hairColor);
    rig.root.position.set(p.x || 0, 0, p.z || 0);
    rig.root.rotation.y = p.rotY || 0;

    if (p.emoji && p.emojiUntil && now < p.emojiUntil) {
      rig.root.add(createEmojiBubbleSprite(p.emoji));
    }
    remotePlayersGroup.add(rig.root);
  });
}
function rebuild3DStones() {
  while (stoneGroup.children.length > 0) {
    stoneGroup.remove(stoneGroup.children[0]);
  }
  if (currentMode === "horror") return;

  messages
    .filter((m) => (m.mapId ?? 0) === selectedMapIdx)
    .forEach((m) => {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 1.4, 0.25),
        new THREE.MeshStandardMaterial({
          color: m.isWarn ? 0xf43f5e : 0x38bdf8,
          emissive: m.isWarn ? 0x9f1239 : 0x0369a1,
          emissiveIntensity: 0.75
        })
      );
      pillar.position.set(m.x, 0.7, m.z);
      stoneGroup.add(pillar);
    });
}

function renderMessageFeed() {
  const feed = document.getElementById("msgFeed");
  if (!feed) return;
  feed.innerHTML = "";
  const mapMsgs = messages.filter((m) => (m.mapId ?? 0) === selectedMapIdx);

  [...mapMsgs].reverse().forEach((m) => {
    const div = document.createElement("div");
    div.className = "msg-item" + (m.isWarn ? " warn-stone" : "");
    div.innerHTML = `
      <div class="msg-meta">
        <span>${m.isWarn ? "⚠️" : "🗿"} ${m.author}（${m.faction}）</span>
        <span>(${Math.round(m.x)}, ${Math.round(m.z)})</span>
      </div>
      <div>${m.text}</div>
      <button type="button" class="resonate-btn" data-id="${m.id}">✨ 時空共鳴 (${m.resonates || 0})</button>
    `;
    feed.appendChild(div);
  });

  feed.querySelectorAll(".resonate-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = messages.find((x) => x.id === btn.dataset.id);
      if (target) {
        target.resonates = (target.resonates || 0) + 1;
        if (useCloud && db) {
          updateFn(refFn(db, `messages/${target.id}`), { resonates: target.resonates });
        } else {
          renderMessageFeed();
        }
      }
    });
  });

  if (selectedMapIdx === -1) {
    updateLobbyBoard3DTexture();
  }
}

function addNewStone(text, x, z, isWarn = false) {
  const clean = text.trim();
  if (!clean) return;
  const role = ROLES[selectedRoleIdx];
  const placeX = selectedMapIdx === -1 ? 7.5 + (Math.random() - 0.5) * 3.2 : x;
  const placeZ = selectedMapIdx === -1 ? 6.2 + (Math.random() - 0.5) * 1.8 : z;

  const newItem = {
    id: "m-" + Date.now(),
    mapId: selectedMapIdx,
    author: playerName,
    faction: role.faction,
    text: clean,
    x: placeX,
    z: placeZ,
    resonates: 1,
    isWarn
  };
  if (useCloud && db) {
    const newRef = pushFn(refFn(db, "messages"));
    newItem.id = newRef.key;
    setFn(newRef, newItem);
  } else {
    messages.push(newItem);
    rebuild3DStones();
    renderMessageFeed();
  }
}

const inscribeBtn = document.getElementById("inscribeBtn");
if (inscribeBtn) {
  inscribeBtn.addEventListener("click", () => {
    const input = document.getElementById("msgInput");
    addNewStone(input.value, playerGroup.position.x, playerGroup.position.z, false);
    input.value = "";
  });
}

const boardModal = document.getElementById("lobbyBoardModal");
const boardModalInput = document.getElementById("boardModalInput");
document.getElementById("boardModalSubmitBtn").addEventListener("click", () => {
  addNewStone(boardModalInput.value, 7.5, 6.2, false);
  boardModalInput.value = "";
  boardModal.classList.add("hidden");
});
document.getElementById("boardModalCloseBtn").addEventListener("click", () => {
  boardModal.classList.add("hidden");
});

const EMOJI_LIST = ["👋", "😂", "😱", "❤️", "🔥", "👑"];
document.querySelectorAll("#emojiDock .emoji-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    triggerMyEmoji(btn.dataset.emoji);
  });
});

// ==========================================
// 12. 互動、樓層鎖定檢查與復活邏輯
// ==========================================
let velocityY = 0;
let isGrounded = true;
let slipTimer = 0;
let slipDir = new THREE.Vector3();
let lastTrapPos = { x: 0, z: 0 };
let lastTrapTitle = "";
let dashParticleTimer = 0;

function getUnfoundItemsForFloor(floorIdx) {
  return relicMeshes.filter((r) => r.floorIdx === floorIdx && !r.found);
}

document.querySelectorAll("#characterGrid .choice-card").forEach((card) => {
  card.addEventListener("click", () => {
    document.querySelectorAll("#characterGrid .choice-card").forEach((c) => c.classList.remove("active"));
    card.classList.add("active");
    selectedRoleIdx = Number(card.dataset.role);
  });
});

document.getElementById("enterLobbyBtn").addEventListener("click", () => {
  const inputName = document.getElementById("nicknameInput").value.trim();
  playerName = inputName || "星穹旅人";

  document.getElementById("characterModal").classList.add("hidden");
  gameStarted = true;
  playerHp = MAX_HP;
  applyRoleSwitch(selectedRoleIdx);
  updatePlayerHpUI();
  updateFlashlightHUD();
  buildCastleLobby();
});

document.getElementById("returnLobbyBtn").addEventListener("click", () => {
  if (isDead || hasWon) return;
  buildCastleLobby();
});

document.getElementById("backLobbyFromWinBtn").addEventListener("click", () => {
  document.getElementById("winModal").classList.add("hidden");
  hasWon = false;
  buildCastleLobby();
});

document.getElementById("playAgainBtn").addEventListener("click", () => {
  document.getElementById("winModal").classList.add("hidden");
  hasWon = false;
  if (selectedMapIdx === 99) {
    enterHorrorMansion();
  } else {
    enterWorldMap(selectedMapIdx);
  }
});

function handleInteractKeyE() {
  if (!gameStarted || isDead || hasWon) return;
  const box = document.getElementById("nearbyRuneBox");

  if (currentMode === "world") {
    if (selectedMapIdx === 0 && christmasHealRoomZone) {
      const dRoom = Math.hypot(
        playerGroup.position.x - christmasHealRoomZone.x,
        playerGroup.position.z - christmasHealRoomZone.z
      );
      if (dRoom <= christmasHealRoomZone.exitRadius + 2.2) {
        playerGroup.position.set(spawnPos.x, 0, spawnPos.z);
        spawnJumpShockwave(playerGroup.position, 0x38bdf8);
        if (box) {
          box.innerHTML = `<strong style="color:#38bdf8;">🌲 離開補血房間</strong><p>已回到聖誕迷宮通道！</p>`;
        }
        return;
      }

      for (const ht of christmasHealTrees) {
        const dTree = Math.hypot(playerGroup.position.x - ht.x, playerGroup.position.z - ht.z);
        if (dTree <= ht.interactRadius) {
          ht.unlocked = true;
          christmasHealRoomZone.used = false;
          playerGroup.position.set(christmasHealRoomZone.x, 0, christmasHealRoomZone.z + 2.2);
          spawnJumpShockwave(playerGroup.position, 0x34d399);
          if (box) {
            box.innerHTML = `<strong style="color:#34d399;">✨ 推開聖誕樹暗門進入補血房間！</strong><p>正在恢復生命值，再次按 <strong>[E]</strong> 可返回迷宮！</p>`;
          }
          return;
        }
      }
    }

    if ((selectedMapIdx === 1 || selectedMapIdx === 2) && themeHealRoomZone) {
      const dRoom = Math.hypot(
        playerGroup.position.x - themeHealRoomZone.x,
        playerGroup.position.z - themeHealRoomZone.z
      );
      if (dRoom <= themeHealRoomZone.exitRadius + 2.2) {
        playerGroup.position.set(spawnPos.x, 0, spawnPos.z);
        spawnJumpShockwave(playerGroup.position, 0x38bdf8);
        if (box) {
          box.innerHTML = `<strong style="color:#38bdf8;">🚪 離開補血房間</strong><p>已回到迷宮通道！</p>`;
        }
        return;
      }

      for (const ent of themeSecretEntrances) {
        const dEnt = Math.hypot(playerGroup.position.x - ent.x, playerGroup.position.z - ent.z);
        if (dEnt <= ent.radius) {
          themeHealRoomZone.used = false;
          playerGroup.position.set(ent.roomX, 0, ent.roomZ + 2.2);
          spawnJumpShockwave(playerGroup.position, selectedMapIdx === 1 ? 0xf43f5e : 0x34d399);
          if (box) {
            box.innerHTML = `<strong style="color:#34d399;">✨ 推開隱藏暗門進入補血房間！</strong><p>正在恢復生命值，再次按 <strong>[E]</strong> 可離開！</p>`;
          }
          return;
        }
      }
    }

    for (const sd of secretDoors) {
      const d = Math.hypot(playerGroup.position.x - sd.x, playerGroup.position.z - sd.z);
      if (d <= sd.radius && (!sd.opened || !sd.claimed)) {
        openSecretDoor(sd);
        return;
      }
    }
  } else if (currentMode === "lobby") {
    if (
      lobbyBoardZone &&
      Math.hypot(playerGroup.position.x - lobbyBoardZone.x, playerGroup.position.z - lobbyBoardZone.z) <=
        lobbyBoardZone.radius
    ) {
      boardModal.classList.remove("hidden");
      setTimeout(() => boardModalInput.focus(), 50);
      return;
    }

    if (b1StairsZone && Math.abs(playerGroup.position.y - b1StairsZone.y) < 2.5) {
      const dB1 = Math.hypot(playerGroup.position.x - b1StairsZone.x, playerGroup.position.z - b1StairsZone.z);
      if (dB1 <= b1StairsZone.radius) {
        playerGroup.position.set(b1StairsZone.destX, b1StairsZone.destY, b1StairsZone.destZ);
        spawnJumpShockwave(playerGroup.position, 0xef4444);
        if (box) {
          box.innerHTML = `<strong style="color:#f87171;">⬇️ 進入 B1 地下一樓通道</strong><p>沿著長廊走到底即可看見【恐怖遊戲】大門！</p>`;
        }
        return;
      }
    }

    for (const st of horrorStairs) {
      if (Math.abs(playerGroup.position.y - st.y) > 2.5) continue;
      const d = Math.hypot(playerGroup.position.x - st.x, playerGroup.position.z - st.z);
      if (d <= st.radius + 1.0) {
        playerGroup.position.set(st.destX, st.destY, st.destZ);
        spawnJumpShockwave(playerGroup.position, 0xfacc15);
        if (box) {
          box.innerHTML = `<strong style="color:#facc15;">${st.label}</strong><p>已切換樓層，請小心腳步！</p>`;
        }
        return;
      }
    }

    for (const lp of lobbyPortals) {
      if (Math.abs(playerGroup.position.y - (lp.y || 0)) > 2.5) continue;
      const d = Math.hypot(playerGroup.position.x - lp.x, playerGroup.position.z - lp.z);
      if (d <= lp.interactRadius) {
        if (!lp.isOpen) {
          lp.isOpen = true;
          spawnJumpShockwave({ x: lp.x, y: lp.y || 0, z: lp.z }, lp.isHorrorDoor ? 0xdc2626 : 0xfacc15);
          if (box) {
            box.innerHTML = lp.isHorrorDoor
              ? `<strong style="color:#f87171;">💀 恐怖遊戲鐵門敞開！</strong><p>走進門框中央或再按一次 <strong>[E]</strong> 進入【三層樓詛咒老宅】！</p>`
              : `<strong style="color:#34d399;">🚪 城堡大門敞開！</strong><p>走進門框中央或再按一次 <strong>[E]</strong> 即可傳送！</p>`;
          }
          return;
        }
        if (lp.mapId === 99) {
          enterHorrorMansion();
        } else {
          enterWorldMap(lp.mapId);
        }
        return;
      }
    }
  } else if (currentMode === "horror") {
    for (const st of horrorStairs) {
      if (Math.abs(currentPlayerFloorY - st.y) > 1.5) continue;
      const d = Math.hypot(playerGroup.position.x - st.x, playerGroup.position.z - st.z);
      if (d <= st.radius) {
        if (st.requiresFloor !== null && st.requiresFloor !== undefined) {
          const unfoundOnFloor = getUnfoundItemsForFloor(st.requiresFloor);
          if (unfoundOnFloor.length > 0) {
            const names = unfoundOnFloor.map((it) => it.name).join("、");
            if (box) {
              box.innerHTML = `<strong style="color:#ef4444;">🔒 下行樓梯被詛咒封印！</strong><p>必須先找齊本層全部恐怖物品（尚缺：${names}）才能往下走！</p>`;
            }
            return;
          }
        }
        currentPlayerFloorY = st.destY;
        playerGroup.position.set(st.destX, currentPlayerFloorY, st.destZ);
        spawnJumpShockwave(playerGroup.position, 0xfacc15);
        if (box) {
          box.innerHTML = `<strong style="color:#facc15;">🪜 已抵達 ${st.toFloor + 1} 樓！</strong><p>繼續搜尋本層恐怖物品與備用電池！</p>`;
        }
        return;
      }
    }

    if (horrorExitDoor && Math.abs(currentPlayerFloorY - horrorExitDoor.y) < 1.5) {
      const dExit = Math.hypot(playerGroup.position.x - horrorExitDoor.x, playerGroup.position.z - horrorExitDoor.z);
      if (dExit <= horrorExitDoor.radius) {
        const total = relicMeshes.filter((r) => r.found).length;
        const needed = relicMeshes.length;
        if (total === needed) {
          hasWon = true;
          document.getElementById("winSummary").textContent =
            `旅人「${playerName}」（${ROLES[selectedRoleIdx].name}）成功集齊三層樓全部 ${needed} 件詛咒物品並逃出【💀 三層樓詛咒老宅】！（出局次數：${deathCount} 次）`;
          document.getElementById("winModal").classList.remove("hidden");
        } else if (box) {
          box.innerHTML = `<strong style="color:#f87171;">🔒 玄關大門被詛咒封印</strong><p>還差 ${needed - total} 件關鍵恐怖物品才能打開老宅大門！</p>`;
        }
      }
    }
  }
}

function handleSwitchCharacterKeyC() {
  if (!gameStarted || isDead || hasWon || currentMode !== "lobby") return;
  if (!lobbyWardrobeZone) return;
  const d = Math.hypot(playerGroup.position.x - lobbyWardrobeZone.x, playerGroup.position.z - lobbyWardrobeZone.z);
  if (d <= lobbyWardrobeZone.radius) {
    applyRoleSwitch(selectedRoleIdx + 1);
    const nextRole = ROLES[selectedRoleIdx];
    const box = document.getElementById("nearbyRuneBox");
    if (box) {
      box.innerHTML = `<strong style="color:#e879f9;">👗 已切換為【${nextRole.name}】！</strong><p>專屬武器與大絕招【${nextRole.ult.name}】已更新！</p>`;
    }
  }
}

const keys = {};
window.addEventListener("keydown", (e) => {
  if (document.activeElement && document.activeElement.tagName === "INPUT") {
    if (e.code === "Enter" && document.activeElement === boardModalInput) {
      addNewStone(boardModalInput.value, 7.5, 6.2, false);
      boardModalInput.value = "";
      boardModal.classList.add("hidden");
    }
    return;
  }

  keys[e.code] = true;
  if (e.code === "Space" && isGrounded && gameStarted && !isDead) {
    velocityY = 6.8;
    isGrounded = false;
    spawnJumpShockwave(playerGroup.position, ROLES[selectedRoleIdx].accentHex);
  }
  if (e.code === "KeyF") triggerWeaponAttack();
  if (e.code === "KeyQ") triggerUltimateSkill();
  if (e.code === "KeyE") handleInteractKeyE();
  if (e.code === "KeyC") handleSwitchCharacterKeyC();

  if (e.code === "KeyT" && gameStarted && !isDead && !hasWon) {
    const box = document.getElementById("nearbyRuneBox");
    if (flashlightBattery <= 0) {
      if (box) {
        box.innerHTML = `<strong style="color:#ef4444;">🪫 手電筒電量已耗盡 (0%)！</strong><p>目前無法開啟手電筒。</p>`;
      }
      return;
    }
    setFlashlightState(!flashlightOn);
    if (box) {
      box.innerHTML = flashlightOn
        ? `<strong style="color:#fde047;">🔦 已開啟手電筒</strong><p>剩餘電量 ${Math.round(flashlightBattery)}%，按下 <strong>[T]</strong> 可隨時關閉省電！</p>`
        : `<strong style="color:#94a3b8;">🔦 已關閉手電筒</strong><p>已停止消耗電池電量。</p>`;
    }
  }

  if (e.code.startsWith("Digit") && gameStarted) {
    const idx = Number(e.code.replace("Digit", "")) - 1;
    if (idx >= 0 && idx < EMOJI_LIST.length) {
      triggerMyEmoji(EMOJI_LIST[idx]);
    }
  }
});
window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

function isBlockedByClosedLobbyDoor(nextX, nextZ) {
  if (currentMode !== "lobby") return false;
  const r = 0.45;
  for (const lp of lobbyPortals) {
    if (Math.abs(playerGroup.position.y - (lp.y || 0)) > 2.0) continue;
    if (lp.openProgress >= 0.65) continue;
    const dx = nextX - lp.x;
    const dz = nextZ - lp.z;
    const cos = Math.cos(-lp.rotY);
    const sin = Math.sin(-lp.rotY);
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;
    if (Math.abs(localX) < lp.halfDoorW + r && Math.abs(localZ) < 0.65 + r) {
      return true;
    }
  }
  return false;
}

function isBlockedByClosedSecretDoor(nextX, nextZ) {
  if (currentMode !== "world") return false;
  const r = 0.42;
  const half = TILE_SIZE * 0.45;
  for (const sd of secretDoors) {
    if (sd.opened) continue;
    if (nextX + r > sd.x - half && nextX - r < sd.x + half && nextZ + r > sd.z - half && nextZ - r < sd.z + half) {
      return true;
    }
  }
  return false;
}

function checkWallCollision(nextX, nextZ) {
  if (isBlockedByClosedLobbyDoor(nextX, nextZ)) return true;
  if (isBlockedByClosedSecretDoor(nextX, nextZ)) return true;
  const r = 0.4;

  if (currentMode === "horror") {
    if (nextX < -20.2 || nextX > 20.2 || nextZ < -20.2 || nextZ > 20.2) return true;
    const curFloor = Math.round(currentPlayerFloorY / 6.8);
    for (const box of wallBoxes) {
      if (box.floorIdx !== undefined && box.floorIdx !== curFloor) continue;
      if (nextX + r > box.minX && nextX - r < box.maxX && nextZ + r > box.minZ && nextZ - r < box.maxZ) {
        return true;
      }
    }
    return false;
  }

  if (currentMode === "world" && nextZ < -36) {
    if (nextX < -4.2 || nextX > 4.2 || nextZ < -53.2 || nextZ > -38.8) return true;
    return false;
  }

  for (const box of wallBoxes) {
    if (nextX + r > box.minX && nextX - r < box.maxX && nextZ + r > box.minZ && nextZ - r < box.maxZ) {
      return true;
    }
  }
  return false;
}

function applyPlayerDamage(sourceTitle, sourceDesc, pushFromX = null, pushFromZ = null) {
  if (isDead || hasWon || (currentMode !== "world" && currentMode !== "horror") || invulnTimer > 0) return;

  if (currentMode === "horror") playScareSound();

  playerHp -= 1;
  invulnTimer = 1.45;
  updatePlayerHpUI();
  spawnJumpShockwave(playerGroup.position, 0xf43f5e);

  if (pushFromX !== null && pushFromZ !== null) {
    const dx = playerGroup.position.x - pushFromX;
    const dz = playerGroup.position.z - pushFromZ;
    const len = Math.hypot(dx, dz) || 1;
    const knockX = playerGroup.position.x + (dx / len) * 1.35;
    const knockZ = playerGroup.position.z + (dz / len) * 1.35;
    if (!checkWallCollision(knockX, knockZ)) {
      playerGroup.position.set(knockX, currentPlayerFloorY, knockZ);
    }
  }

  if (playerHp > 0) {
    document.getElementById("nearbyRuneBox").innerHTML =
      `<strong style="color:#fda4af;">💔 受到【${sourceTitle}】驚嚇／攻擊（-1 HP）！</strong><p>${sourceDesc} 剩餘生命 ${playerHp} / ${MAX_HP}！</p>`;
    return;
  }

  if (currentShield > 0) {
    currentShield--;
    playerHp = 2;
    updatePlayerHpUI();
    document.getElementById("shieldCount").textContent = currentShield;
    document.getElementById("nearbyRuneBox").innerHTML =
      `<strong style="color:#34d399;">🛡️ 生命聖瓶護盾發動！</strong><p>抵擋致命一擊並恢復至 2 格生命值！</p>`;
    return;
  }

  isDead = true;
  deathCount++;
  document.getElementById("deathCount").textContent = deathCount;
  lastTrapPos = { x: playerGroup.position.x, z: playerGroup.position.z };
  lastTrapTitle = sourceTitle;

  document.getElementById("deathTitle").textContent = `生命歸零（最後一擊：${sourceTitle}）！`;
  document.getElementById("deathDesc").textContent =
    currentMode === "horror"
      ? `${sourceDesc} 你在三層樓老宅中失去意識，即將送回 3 樓起始臥室...`
      : `${sourceDesc} 累計受傷 3 次已送回起點，要為後來的平行旅人留下一句警告嗎？`;
  document.getElementById("deathWarnInput").value = "";
  document.getElementById("deathModal").classList.remove("hidden");
}

function handleTrapHit(typeKey) {
  const mapCfg = MAPS[selectedMapIdx];
  const trapMeta = mapCfg.trapsInfo[typeKey];

  if (typeKey === 3 && slipTimer <= 0) {
    slipTimer = 0.65;
    slipDir.set(Math.sin(playerGroup.rotation.y), 0, Math.cos(playerGroup.rotation.y)).normalize();
    document.getElementById("nearbyRuneBox").innerHTML =
      `<strong style="color:#facc15;">🧊 腳底打滑！</strong><p>踩中滑溜地面正在向前失控衝刺，快按空白鍵跳起！</p>`;
    return;
  }

  applyPlayerDamage(trapMeta.title, trapMeta.desc);
}

function respawnPlayer() {
  if (currentMode === "horror") {
    currentPlayerFloorY = 2 * 6.8;
    playerGroup.position.set(spawnPos.x, currentPlayerFloorY, spawnPos.z);
  } else {
    playerGroup.position.set(spawnPos.x, 0, spawnPos.z);
  }
  playerHp = MAX_HP;
  invulnTimer = 1.0;
  updatePlayerHpUI();
  velocityY = 0;
  isGrounded = true;
  slipTimer = 0;
  isDead = false;
  document.getElementById("deathModal").classList.add("hidden");
}

document.getElementById("leaveWarnRespawnBtn").addEventListener("click", () => {
  const warnText = document.getElementById("deathWarnInput").value.trim() || `小心！這裡有${lastTrapTitle}！`;
  if (currentMode !== "horror") addNewStone(warnText, lastTrapPos.x, lastTrapPos.z, true);
  respawnPlayer();
});

document.getElementById("justRespawnBtn").addEventListener("click", respawnPlayer);

// ==========================================
// 13. 主遊戲迴圈
// ==========================================
const clock = new THREE.Clock();
let lastSyncTime = 0;
let lastBatteryHudTick = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  updateVFX(dt, elapsed);

  for (const updatePaint of animatedPaintings) updatePaint(elapsed);

  if (snowParticles) {
    const posAttr = snowParticles.geometry.getAttribute("position");
    for (let i = 0; i < posAttr.count; i++) {
      let sy = posAttr.getY(i) - dt * 2.1;
      if (sy < 0.2) sy = 13.5;
      posAttr.setY(i, sy);
    }
    posAttr.needsUpdate = true;
  }

  secretTeleporters.forEach((tp) => {
    if (tp.ring) tp.ring.rotation.z += dt * 2.2;
  });

  if (teleportCooldown > 0) {
    teleportCooldown = Math.max(0, teleportCooldown - dt);
  }

  if (myEmojiSprite && Date.now() >= myEmojiExpireAt) {
    playerGroup.remove(myEmojiSprite);
    myEmojiSprite = null;
    myActiveEmoji = "";
  } else if (myEmojiSprite) {
    myEmojiSprite.position.y = 3.25 + Math.sin(elapsed * 5) * 0.08;
  }

  if (gameStarted && flashlightOn) {
    flashlightBattery = Math.max(0, flashlightBattery - dt * 2.6);
    if (flashlightBattery <= 0) {
      setFlashlightState(false);
    } else {
      const flicker = Math.sin(elapsed * 29) * Math.cos(elapsed * 13);
      flashlight.intensity = flicker > 0.9 ? 2.4 : 7.2;
      beamMat.opacity = flicker > 0.9 ? 0.03 : 0.11;
      if (elapsed - lastBatteryHudTick > 0.4) {
        lastBatteryHudTick = elapsed;
        updateFlashlightHUD();
      }
    }
  }

  if (invulnTimer > 0) {
    invulnTimer = Math.max(0, invulnTimer - dt);
    playerRig.modelRoot.visible = Math.floor(elapsed * 20) % 2 === 0;
  } else {
    playerRig.modelRoot.visible = true;
  }

  flickeringLights.forEach((fl) => {
    const wave = Math.sin(elapsed * 18 + fl.seed) * Math.cos(elapsed * 7.3 + fl.seed);
    const isDim = wave > 0.72;
    fl.light.intensity = isDim ? 0.12 : 1.45;
    fl.mat.color.setHex(isDim ? 0x451a03 : 0xfef08a);
  });

  if (lobbyAstrolabe) {
    lobbyAstrolabe.rotation.y = elapsed * 0.7;
    lobbyAstrolabe.children[1].rotation.z = elapsed * 1.2;
  }
  if (grandChandelierGroup) {
    grandChandelierGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.08;
    grandChandelierGroup.position.y = 14.6 + Math.sin(elapsed * 1.5) * 0.08;
  }
  if (wardrobeMirrorsGroup) {
    wardrobeMirrorsGroup.rotation.y = elapsed * 0.65;
  }

  lobbyPortals.forEach((lp) => {
    const targetOpen = lp.isOpen ? 1 : 0;
    lp.openProgress += (targetOpen - lp.openProgress) * Math.min(1, dt * 7);
    const maxAngle = Math.PI * 0.56;
    lp.leftPivot.rotation.y = -lp.openProgress * maxAngle;
    lp.rightPivot.rotation.y = lp.openProgress * maxAngle;
    lp.vortexMat.opacity = 0.14 + lp.openProgress * 0.34;
  });

  let isMoving = false;
  let isRunning = false;

  if (gameStarted && !isDead && !hasWon) {
    const role = ROLES[selectedRoleIdx];
    const moveVec = new THREE.Vector3();
    if (keys["KeyW"] || keys["ArrowUp"]) moveVec.z -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) moveVec.z += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) moveVec.x -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) moveVec.x += 1;

    isRunning = Boolean(keys["ShiftLeft"] || keys["ShiftRight"]);
    const baseSpeed = role.speed * (isRunning ? 1.55 : 1.0);

    if (slipTimer > 0) {
      slipTimer -= dt;
      isMoving = true;
      const sx = playerGroup.position.x + slipDir.x * 13.5 * dt;
      const sz = playerGroup.position.z + slipDir.z * 13.5 * dt;
      if (!checkWallCollision(sx, playerGroup.position.z)) playerGroup.position.x = sx;
      if (!checkWallCollision(playerGroup.position.x, sz)) playerGroup.position.z = sz;
    } else if (moveVec.lengthSq() > 0) {
      moveVec.normalize();
      isMoving = true;

      const forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      forward.y = 0;
      if (forward.lengthSq() < 0.0001) forward.set(0, 0, -1);
      forward.normalize();

      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
      const worldMove = new THREE.Vector3()
        .addScaledVector(right, moveVec.x)
        .addScaledVector(forward, -moveVec.z)
        .normalize();

      const nextX = playerGroup.position.x + worldMove.x * baseSpeed * dt;
      const nextZ = playerGroup.position.z + worldMove.z * baseSpeed * dt;

      if (!checkWallCollision(nextX, playerGroup.position.z)) playerGroup.position.x = nextX;
      if (!checkWallCollision(playerGroup.position.x, nextZ)) playerGroup.position.z = nextZ;

      const targetAngle = Math.atan2(worldMove.x, worldMove.z);
      let diff = targetAngle - playerGroup.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerGroup.rotation.y += diff * Math.min(1, dt * 15);

      if (isRunning) {
        dashParticleTimer += dt;
        if (dashParticleTimer >= 0.045) {
          dashParticleTimer = 0;
          spawnDashTrail(playerGroup.position, role.accentHex);
        }
      }
    }

   const groundY =
      currentMode === "horror"
        ? currentPlayerFloorY
        : currentMode === "lobby" && playerGroup.position.x >= 44
          ? -6.5
          : 0;
    velocityY -= 19.6 * dt;
    playerGroup.position.y += velocityY * dt;
    if (playerGroup.position.y <= groundY) {
      playerGroup.position.y = groundY;
      velocityY = 0;
      isGrounded = true;
    }

    const prevTarget = controls.target.clone();
    const targetLook = new THREE.Vector3(
      playerGroup.position.x,
      playerGroup.position.y + 1.55,
      playerGroup.position.z
    );
    controls.target.copy(targetLook);
    camera.position.add(targetLook.clone().sub(prevTarget));
    controls.update();

    if (currentMode === "lobby") {
      for (const lp of lobbyPortals) {
        if (Math.abs(playerGroup.position.y - (lp.y || 0)) > 2.5) continue;
        const d = Math.hypot(playerGroup.position.x - lp.x, playerGroup.position.z - lp.z);
        if (lp.isOpen && d <= lp.enterRadius) {
          if (lp.mapId === 99) {
            enterHorrorMansion();
          } else {
            enterWorldMap(lp.mapId);
          }
          break;
        }
      }
    } else if (currentMode === "world") {
      if (selectedMapIdx === 0) {
        for (const wd of christmasWarpDoors) {
          const dWarp = Math.hypot(playerGroup.position.x - wd.x, playerGroup.position.z - wd.z);
          if (dWarp <= wd.radius && teleportCooldown <= 0) {
            const target = getNextUnfoundRelicTarget();
            let safeX = target.x;
            let safeZ = target.z;
            if (checkWallCollision(safeX, safeZ)) {
              safeX = target.x;
              safeZ = target.z - 1.8;
            }
            teleportCooldown = 1.2;
            playerGroup.position.set(safeX, 0, safeZ);
            spawnJumpShockwave(playerGroup.position, 0x38bdf8);
            playPickupSound(true);
            document.getElementById("nearbyRuneBox").innerHTML =
              `<strong style="color:#7dd3fc;">🚪 穿過聖誕隱藏傳送門！</strong><p>已傳送至【${target.name}】附近！</p>`;
            break;
          }
        }

        if (christmasHealRoomZone) {
          const dHeal = Math.hypot(
            playerGroup.position.x - christmasHealRoomZone.x,
            playerGroup.position.z - christmasHealRoomZone.z
          );
          if (dHeal <= christmasHealRoomZone.healRadius && !christmasHealRoomZone.used) {
            christmasHealRoomZone.used = true;
            playerHp = MAX_HP;
            updatePlayerHpUI();
            playPickupSound(true);
            spawnJumpShockwave(playerGroup.position, 0x34d399);
            document.getElementById("nearbyRuneBox").innerHTML =
              `<strong style="color:#34d399;">💚 聖誕聖泉完全治癒！</strong><p>生命值已補滿至 ${MAX_HP} / ${MAX_HP}，按 <strong>[E]</strong> 可離開房間！</p>`;
          }
        }

        for (const sb of rollingSnowballs) {
          sb.x += sb.vx * dt;
          sb.z += sb.vz * dt;
          if (checkWallCollision(sb.x + Math.sign(sb.vx) * 0.5, sb.z)) {
            sb.vx = -sb.vx;
            sb.x += sb.vx * dt * 2;
          }
          if (checkWallCollision(sb.x, sb.z + Math.sign(sb.vz) * 0.5)) {
            sb.vz = -sb.vz;
            sb.z += sb.vz * dt * 2;
          }
          sb.mesh.position.set(sb.x, 0.78, sb.z);
          sb.mesh.rotation.x += sb.vz * dt * 1.4;
          sb.mesh.rotation.z -= sb.vx * dt * 1.4;

          if (sb.hitCooldown > 0) sb.hitCooldown = Math.max(0, sb.hitCooldown - dt);
          const dBall = Math.hypot(playerGroup.position.x - sb.x, playerGroup.position.z - sb.z);
          if (dBall < sb.radius + 0.45 && sb.hitCooldown <= 0 && isGrounded) {
            sb.hitCooldown = 1.2;
            applyPlayerDamage("巨大滾雪球", "被高速滾動的雪球撞飛了！按空白鍵跳起可閃避！", sb.x, sb.z);
          }
        }
      }

      if ((selectedMapIdx === 1 || selectedMapIdx === 2) && themeHealRoomZone) {
        const dHeal = Math.hypot(
          playerGroup.position.x - themeHealRoomZone.x,
          playerGroup.position.z - themeHealRoomZone.z
        );
        if (dHeal <= themeHealRoomZone.healRadius && !themeHealRoomZone.used) {
          themeHealRoomZone.used = true;
          playerHp = MAX_HP;
          updatePlayerHpUI();
          playPickupSound(true);
          spawnJumpShockwave(playerGroup.position, 0x34d399);
          document.getElementById("nearbyRuneBox").innerHTML =
            `<strong style="color:#34d399;">💚 隱藏補血室治癒完成！</strong><p>生命值已恢復至 ${MAX_HP} / ${MAX_HP}，按 <strong>[E]</strong> 可離開！</p>`;
        }
      }

      if (teleportCooldown <= 0) {
        for (const tp of secretTeleporters) {
          const dTp = Math.hypot(playerGroup.position.x - tp.x, playerGroup.position.z - tp.z);
          if (dTp <= tp.radius) {
            teleportCooldown = 1.1;
            playerGroup.position.set(tp.destX, 0, tp.destZ);
            spawnJumpShockwave(playerGroup.position, 0x38bdf8);
            playPickupSound(true);
            document.getElementById("nearbyRuneBox").innerHTML =
              `<strong style="color:#7dd3fc;">🌀 觸發秘密傳送陣！</strong><p>空間扭曲，已轉移至隱藏區域！</p>`;
            break;
          }
        }
      }

      if (isGrounded && slipTimer <= 0 && invulnTimer <= 0) {
        for (const tr of trapList) {
          if (Math.hypot(playerGroup.position.x - tr.x, playerGroup.position.z - tr.z) < tr.radius) {
            handleTrapHit(tr.typeKey);
            break;
          }
        }
      }
    } else if (currentMode === "horror") {
      const curFloor = Math.round(currentPlayerFloorY / 6.8);
      for (const bat of horrorBatteries) {
        if (bat.collected || bat.floor !== curFloor) continue;
        bat.mesh.rotation.y = elapsed * 2.2;
        if (Math.hypot(playerGroup.position.x - bat.x, playerGroup.position.z - bat.z) < 1.35) {
          bat.collected = true;
          bat.mesh.visible = false;
          flashlightBattery = Math.min(100, flashlightBattery + 45);
          updateFlashlightHUD();
          playPickupSound(true);
          spawnJumpShockwave(playerGroup.position, 0x10b981);
          document.getElementById("nearbyRuneBox").innerHTML =
            `<strong style="color:#34d399;">🔋 拾取備用電池！</strong><p>手電筒電量恢復至 ${Math.round(flashlightBattery)}%！</p>`;
        }
      }
    }

    let nearestGhostDist = Infinity;
    for (const mon of worldMonsters) {
      if (!mon.alive) continue;
      if (currentMode === "horror") {
        const curFloor = Math.round(currentPlayerFloorY / 6.8);
        if (mon.floorIdx !== curFloor) {
          mon.mesh.visible = false;
          continue;
        }
        mon.mesh.visible = true;
      }

      if (mon.hitFlash > 0) {
        mon.hitFlash = Math.max(0, mon.hitFlash - dt);
        const isFlashing = mon.hitFlash > 0;
        mon.flashMaterials.forEach((fm) => {
          fm.mat.emissive.setHex(isFlashing ? 0xffffff : 0x000000);
          fm.mat.emissiveIntensity = isFlashing ? 0.9 : 0;
        });
      }

      if (mon.stunTimer > 0) {
        mon.stunTimer = Math.max(0, mon.stunTimer - dt);
        mon.mesh.rotation.z = Math.sin(elapsed * 28) * 0.22;
        continue;
      }
      mon.mesh.rotation.z = 0;

      const dxP = playerGroup.position.x - mon.x;
      const dzP = playerGroup.position.z - mon.z;
      const distP = Math.hypot(dxP, dzP);

      if (currentMode === "horror" && distP < nearestGhostDist) {
        nearestGhostDist = distP;
      }

      if (distP < 11.5 && distP > 0.01) {
        const chaseSpeed = mon.decorType === "horror" ? 3.25 : 2.95;
        const stepX = (dxP / distP) * chaseSpeed * dt;
        const stepZ = (dzP / distP) * chaseSpeed * dt;
        if (!checkWallCollision(mon.x + stepX, mon.z)) mon.x += stepX;
        if (!checkWallCollision(mon.x, mon.z + stepZ)) mon.z += stepZ;
        mon.mesh.rotation.y = Math.atan2(dxP, dzP);
      } else {
        mon.x = mon.baseX + Math.cos(elapsed * 1.4 + mon.baseZ) * 1.35;
        mon.z = mon.baseZ + Math.sin(elapsed * 1.4 + mon.baseX) * 1.35;
      }

      mon.mesh.position.set(mon.x, mon.y || 0, mon.z);

      if (mon.specialAnimPart) {
        if (mon.decorType === "christmas") {
          mon.specialAnimPart.rotation.y = elapsed * 2.5;
        } else if (mon.decorType === "banquet") {
          mon.specialAnimPart.rotation.x = Math.sin(elapsed * 4.2) * 0.45;
        } else if (mon.decorType === "hospital") {
          mon.specialAnimPart.rotation.y = elapsed * 3.2;
        } else if (mon.ghostType === "sadako") {
          mon.specialAnimPart.rotation.z = Math.sin(elapsed * 6) * 0.2;
        } else if (mon.ghostType === "headless") {
          mon.specialAnimPart.rotation.z = Math.sin(elapsed * 3.5) * 0.35;
        } else if (mon.ghostType === "bride") {
          mon.specialAnimPart.rotation.y = elapsed * 2.8;
        }
      }

      if (mon.attackCooldown > 0) mon.attackCooldown = Math.max(0, mon.attackCooldown - dt);
      if (distP < 1.35 && mon.attackCooldown <= 0 && invulnTimer <= 0 && isGrounded) {
        mon.attackCooldown = 1.45;
        applyPlayerDamage(mon.name, `被${mon.name}近身襲擊！可按滑鼠左鍵／[F] 揮武或 [Q] 放絕招反擊！`, mon.x, mon.z);
      }
    }

    if (currentMode === "horror" && nearestGhostDist < 12.5) {
      const intensity = Math.max(0.25, 1 - nearestGhostDist / 12.5);
      heartbeatTimer -= dt * (1 + intensity * 1.6);
      if (heartbeatTimer <= 0) {
        heartbeatTimer = 0.72;
        playHeartbeatSound(intensity);
      }
    }

    if (currentMode === "world" || currentMode === "horror") {
      let foundCount = 0;
      relicMeshes.forEach((rel) => {
        if (rel.found) {
          foundCount++;
          return;
        }
        rel.mesh.rotation.y = elapsed * 1.6;
        const sameFloor = currentMode !== "horror" || Math.abs((rel.y || 0) - currentPlayerFloorY) < 1.5;
        if (sameFloor && Math.hypot(playerGroup.position.x - rel.x, playerGroup.position.z - rel.z) < 1.45) {
          rel.found = true;
          rel.mesh.visible = false;
          foundCount++;
          playPickupSound(false);
          spawnJumpShockwave(playerGroup.position, 0xfacc15);
          const li = document.getElementById(`relic-${rel.id}`);
          if (li) {
            li.textContent = `${rel.name} — 已尋獲`;
            li.classList.add("found");
          }
          document.getElementById("relicCount").textContent = `${foundCount} / ${relicMeshes.length}`;
        }
      });

      if (currentMode === "world" && foundCount === relicMeshes.length && portalMesh) {
        portalMesh.rotation.z = elapsed * 2.0;
        const px = portalMesh.userData.x;
        const pz = portalMesh.userData.z;
        if (Math.hypot(playerGroup.position.x - px, playerGroup.position.z - pz) < 1.85) {
          hasWon = true;
          document.getElementById("winSummary").textContent =
            `旅人「${playerName}」（${ROLES[selectedRoleIdx].name}）成功集齊【${MAPS[selectedMapIdx].name}】全部 ${foundCount} 件聖物並通過傳送門！（出局次數：${deathCount} 次）`;
          document.getElementById("winModal").classList.remove("hidden");
        }
      }
    }

   if (currentMode === "lobby" && elapsed - lastSyncTime > 0.5) {
      lastSyncTime = elapsed;
      syncMyPresence();
    }
  }

  animateCharacterLimbs(playerRig, isMoving, isRunning, elapsed);
  renderer.render(scene, camera);
  }

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

(async function boot() {
  await initFirebaseIfConfigured();
  if (useCloud && db) {
   
    onValueFn(refFn(db, "messages"), (snap) => {
      const val = snap.val();
      if (val) {
        messages = Object.entries(val).map(([key, item]) => ({
          ...item,
          id: item.id || key
        }));
        rebuild3DStones();
        renderMessageFeed();
      }
    });onValueFn(refFn(db, "players"), (snap) => {
      renderRemotePlayers(snap.val());
    });
  }
  buildCastleLobby();
  animate();
})();
// 1. 換角按鈕（#btn-character）：不再卡換裝台距離，直接開角色選單
// ==========================================
// 手機版觸控控制（修正換角、手電筒、補血室傳送）
// ==========================================
if (typeof triggerWeaponAttack === "function") {
  window.triggerWeaponAttack = triggerWeaponAttack;
}
if (typeof triggerUltimateSkill === "function") {
  window.triggerUltimateSkill = triggerUltimateSkill;
}
if (typeof setFlashlightState === "function") {
  window.setFlashlightState = setFlashlightState;
}
if (typeof handleInteractKeyE === "function") {
  window.handleInteractKeyE = handleInteractKeyE;
}

const mobileChatToggleBtn = document.getElementById("mobile-toggle-chat");
const mobileRightPanelEl = document.getElementById("rightPanel");
if (mobileChatToggleBtn && mobileRightPanelEl) {
  mobileChatToggleBtn.addEventListener("click", () => {
    mobileRightPanelEl.classList.toggle("mobile-open");
  });
}

const oldBeam = document.getElementById("mobile-flashlight-beam");
if (oldBeam) oldBeam.remove();

function dispatchGameKey(type, key, code, keyCode) {
  const opts = {
    key,
    code,
    keyCode,
    which: keyCode,
    bubbles: true,
    cancelable: true
  };
  window.dispatchEvent(new KeyboardEvent(type, opts));
  document.dispatchEvent(new KeyboardEvent(type, opts));
}

// 1. 換角按鈕（#btn-character）：開窗＋遊戲中直接套用新角色並關閉
const mobileCharacterBtn = document.getElementById("btn-character");
const mobileCharModal =
  document.getElementById("characterModal") ||
  document.getElementById("roleModal");
const enterLobbyBtnEl = document.getElementById("enterLobbyBtn");
const mobileControlsEl = document.getElementById("mobile-controls");
const emojiDockEl = document.getElementById("emojiDock");

let isSwitchingRoleInGame = false;

function setMobileHudForModal(isOpen) {
  if (mobileControlsEl) {
    mobileControlsEl.style.zIndex = isOpen ? "10" : "";
    mobileControlsEl.style.pointerEvents = isOpen ? "none" : "";
  }
  if (emojiDockEl) {
    emojiDockEl.style.zIndex = isOpen ? "10" : "";
    emojiDockEl.style.pointerEvents = isOpen ? "none" : "";
  }
}

function closeRoleModalAndApply() {
  if (!mobileCharModal) return;

  const inputName = document.getElementById("nicknameInput")?.value?.trim();
  if (inputName) playerName = inputName;

  mobileCharModal.classList.add("hidden");
  mobileCharModal.style.display = "none";
  mobileCharModal.style.zIndex = "";
  mobileCharModal.style.pointerEvents = "";
  setMobileHudForModal(false);

  if (typeof applyRoleSwitch === "function") {
    applyRoleSwitch(selectedRoleIdx);
  }
  if (typeof updatePlayerHpUI === "function") updatePlayerHpUI();
  if (typeof updateFlashlightHUD === "function") updateFlashlightHUD();
  if (typeof syncMyPresence === "function") syncMyPresence();

  isSwitchingRoleInGame = false;
}

if (mobileCharacterBtn && mobileCharModal) {
  mobileCharacterBtn.addEventListener("click", (e) => {
    e.preventDefault();
    isSwitchingRoleInGame = true;
    mobileCharModal.classList.remove("hidden");
    mobileCharModal.style.display = "flex";
    mobileCharModal.style.zIndex = "99999";
    mobileCharModal.style.pointerEvents = "auto";
    setMobileHudForModal(true);
  });
}

if (enterLobbyBtnEl && mobileCharModal) {
  const onConfirmRole = (e) => {
    if (!gameStarted && !isSwitchingRoleInGame) return;
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") {
      e.stopImmediatePropagation();
    }
    closeRoleModalAndApply();
  };

  enterLobbyBtnEl.addEventListener("click", onConfirmRole, true);
}

// 輔助：手電筒切換（與電腦版 KeyT 相同電量判斷與 HUD）
function toggleMobileFlashlight() {
  if (!gameStarted || isDead || hasWon) return;
  const box = document.getElementById("nearbyRuneBox");
  if (typeof flashlightBattery === "number" && flashlightBattery <= 0) {
    if (box) {
      box.innerHTML = `<strong style="color:#ef4444;">🪫 手電筒電量已耗盡 (0%)！</strong><p>目前無法開啟手電筒。</p>`;
    }
    return;
  }
  if (typeof setFlashlightState === "function") {
    setFlashlightState(!flashlightOn);
  }
  if (box) {
    box.innerHTML = flashlightOn
      ? `<strong style="color:#fde047;">🔦 已開啟手電筒</strong><p>剩餘電量 ${Math.round(flashlightBattery)}%，再按一次可關閉省電！</p>`
      : `<strong style="color:#94a3b8;">🔦 已關閉手電筒</strong><p>已停止消耗電池電量。</p>`;
  }
}

// 輔助：迷宮補血領域傳送（放寬半徑 + 重置 used 旗標）
function tryMobileHealRoomTeleport() {
  if (currentMode !== "world" || typeof handleInteractKeyE !== "function") return false;
  const box = document.getElementById("nearbyRuneBox");

  if (selectedMapIdx === 0 && christmasHealRoomZone) {
    const px = playerGroup.position.x;
    const pz = playerGroup.position.z;
    const dRoom = Math.hypot(px - christmasHealRoomZone.x, pz - christmasHealRoomZone.z);
    if (dRoom <= christmasHealRoomZone.exitRadius + 4.5) {
      playerGroup.position.set(spawnPos.x, 0, spawnPos.z);
      spawnJumpShockwave(playerGroup.position, 0x38bdf8);
      return true;
    }
    for (const ht of christmasHealTrees) {
      if (Math.hypot(px - ht.x, pz - ht.z) <= ht.interactRadius + 2.2) {
        ht.unlocked = true;
        christmasHealRoomZone.used = false;
        playerGroup.position.set(christmasHealRoomZone.x, 0, christmasHealRoomZone.z);
        spawnJumpShockwave(playerGroup.position, 0x34d399);
        if (box) {
          box.innerHTML = `<strong style="color:#34d399;">✨ 已傳送進聖誕補血房間！</strong><p>正在恢復生命值，再按一次 [E] 可離開。</p>`;
        }
        return true;
      }
    }
  }

  if ((selectedMapIdx === 1 || selectedMapIdx === 2) && themeHealRoomZone) {
    const px = playerGroup.position.x;
    const pz = playerGroup.position.z;
    const dRoom = Math.hypot(px - themeHealRoomZone.x, pz - themeHealRoomZone.z);
    if (dRoom <= themeHealRoomZone.exitRadius + 4.5) {
      playerGroup.position.set(spawnPos.x, 0, spawnPos.z);
      spawnJumpShockwave(playerGroup.position, 0x38bdf8);
      return true;
    }
    for (const ent of themeSecretEntrances) {
      if (Math.hypot(px - ent.x, pz - ent.z) <= ent.radius + 2.2) {
        themeHealRoomZone.used = false;
        playerGroup.position.set(ent.roomX, 0, ent.roomZ);
        spawnJumpShockwave(playerGroup.position, selectedMapIdx === 1 ? 0xf43f5e : 0x34d399);
        if (box) {
          box.innerHTML = `<strong style="color:#34d399;">✨ 已傳送進隱藏補血室！</strong><p>正在恢復生命值，再按一次 [E] 可離開。</p>`;
        }
        return true;
      }
    }
  }
  return false;
}

// 2. 一般按鍵（方向鍵、跳躍 Space、互動 E、手電筒 T、大絕 Q）
document.querySelectorAll(".ctrl-btn[data-key]").forEach((btn) => {
  const key = btn.dataset.key || "";
  const code = btn.dataset.code || "";
  const keyCode =
    code === "Space"
      ? 32
      : code === "KeyE"
        ? 69
        : code === "KeyT"
          ? 84
          : code === "KeyQ"
            ? 81
            : code === "KeyW"
              ? 87
              : code === "KeyA"
                ? 65
                : code === "KeyS"
                  ? 83
                  : code === "KeyD"
                    ? 68
                    : key ? key.toUpperCase().charCodeAt(0) : 0;

  let isPressed = false;

  const pressKey = (e) => {
    e.preventDefault();
    if (isPressed) return;
    isPressed = true;
    if (btn.setPointerCapture && e.pointerId !== undefined) {
      try {
        btn.setPointerCapture(e.pointerId);
      } catch (_) {}
    }

    if (code === "KeyT") {
      toggleMobileFlashlight();
      return;
    }

    if (code === "KeyE") {
      if (!tryMobileHealRoomTeleport() && typeof handleInteractKeyE === "function") {
        handleInteractKeyE();
      }
      return;
    }

    if (code === "KeyQ") {
      if (typeof window.triggerUltimateSkill === "function") {
        window.triggerUltimateSkill();
      }
      return;
    }

    dispatchGameKey("keydown", key, code, keyCode);
  };

  const releaseKey = (e) => {
    if (!isPressed) return;
    isPressed = false;
    if (code !== "KeyT" && code !== "KeyQ" && code !== "KeyE") {
      dispatchGameKey("keyup", key, code, keyCode);
    }
    if (btn.releasePointerCapture && e && e.pointerId !== undefined) {
      try {
        btn.releasePointerCapture(e.pointerId);
      } catch (_) {}
    }
  };

  btn.addEventListener("pointerdown", pressKey);
  btn.addEventListener("pointerup", releaseKey);
  btn.addEventListener("pointercancel", releaseKey);
  btn.addEventListener("lostpointercapture", releaseKey);
});

// 3. 攻擊按鈕（#btn-attack）
const mobileAttackBtn = document.getElementById("btn-attack");
if (mobileAttackBtn) {
  mobileAttackBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (typeof window.triggerWeaponAttack === "function") {
      window.triggerWeaponAttack();
    }
  });
}