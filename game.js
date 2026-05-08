// DOM Elements - Cache all selectors
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const dialogueText = document.getElementById("dialogueText");
const sceneLabel = document.getElementById("sceneLabel");
const memoryCount = document.getElementById("memoryCount");
const willCount = document.getElementById("willCount");
const overlay = document.getElementById("overlay");
const endingTitle = document.getElementById("endingTitle");
const endingText = document.getElementById("endingText");
const restartBtn = document.getElementById("restartBtn");
const finalChoiceBox = document.getElementById("finalChoiceBox");
const stayBtn = document.getElementById("stayBtn");
const returnBtn = document.getElementById("returnBtn");
const volumeControl = document.getElementById("volumeControl");

// Constants
const W = canvas.width;
const H = canvas.height;
const GAME_TITLE = "Nơi Giấc Mơ Quay Lại";
const SAVE_KEY = "noi-giac-mo-quay-lai-save-v1";
const SETTINGS_KEY = "noi-giac-mo-quay-lai-settings-v1";
const HAZARD_COOLDOWN = 45;

const INTERACT_COOLDOWN = 8;

const PARTICLE_POOL_SIZE = 200;
const FLOAT_TEXT_POOL_SIZE = 50;
const DIFFICULTY_PRESETS = {
  easy: { label: "DỄ", hazardScale: 0.75, regenScale: 1.35, scoreBonus: -5 },
  normal: { label: "THƯỜNG", hazardScale: 1, regenScale: 1, scoreBonus: 0 },
  hard: { label: "KHÓ", hazardScale: 1.28, regenScale: 0.75, scoreBonus: 8 },
};
const SCENE_PRESSURE = {
  roomPast: -5,
  city: 24,
  station: 18,
  bridge: 14,
  factory: 22,
  rooftop: 26,
  roomNow: -10,
};
const PUZZLES = {
  cityGate: {
    layers: [
      { sequence: ["mua", "it", "thoi"], hint: "Ghép câu đang đuổi theo bạn trong thành phố." },
      { sequence: ["it", "mua", "thoi"], hint: "Đổi góc nhìn: IT -> MUA -> THÔI." },
    ],
    checkpointEveryLayer: true,
  },
  stationGate: {
    layers: [
      { sequence: ["dem", "tho", "di"], hint: "Nhịp sống đúng là: ĐÊM -> THỞ -> ĐI." },
      { sequence: ["tho", "dem", "di"], hint: "Đổi nhịp thở để tìm lối ra." },
    ],
    checkpointEveryLayer: true,
  },
  factoryGate: {
    layers: [
      { sequence: ["dung", "tho", "lai"], hint: "Để vượt kiệt sức: DỪNG -> THỞ -> LẠI." },
      { sequence: ["tho", "dung", "lai"], hint: "Giữ nhịp ổn định trước khi quay lại." },
      { sequence: ["lai", "tho", "dung"], hint: "Lớp cuối: quay lại nhưng không đánh mất chính mình." },
    ],
    checkpointEveryLayer: true,
  },
};
const CHAPTER_CINEMATICS = {
  roomPast: { title: "Chapter I - Hạt mầm", subtitle: "Nơi một giấc mơ bắt đầu thở." },
  city: { title: "Chapter II - Tiếng ồn", subtitle: "Thành phố học cách bóp nghẹt hy vọng." },
  station: { title: "Chapter III - Trạm chờ", subtitle: "Đi tiếp dù chưa biết đi đâu." },
  bridge: { title: "Chapter IV - Đối diện", subtitle: "Nhặt lại những bản ngã đã bỏ quên." },
  factory: { title: "Chapter V - Kiệt sức", subtitle: "Giữa guồng máy, giữ lại một hơi thở." },
  rooftop: { title: "Chapter VI - Bờ vực", subtitle: "Đêm tối nhất cũng là lúc nhìn rõ mình nhất." },
  roomNow: { title: "Chapter VII - Quay lại", subtitle: "Một cú click cứu phần cuối linh hồn." },
};
const ECHO_VISION_KEY = "q";
const ELYSIUM_ZONES = {
  city: "THE NEON CITY",
  station: "THE FLOATING LIBRARY",
  bridge: "THE RAIN DISTRICT",
  silentApartments: "THE SILENT APARTMENTS",
  voidSea: "THE VOID SEA",
  factory: "THE VOID SEA",
};
const SOUND_PATTERNS = {
  aptSound: ["breath", "typing", "knock", "whisper"],
};
const STITCH_PUZZLES = {
  apartmentCore: ["thread-a", "thread-c", "thread-b", "thread-d"],
};

// Input & Game State
const input = new Set();
const particles = [];
const floatTexts = [];
const bossStates = new Map();
const controlState = {
  touchX: 0,
  touchY: 0,
  gamepadX: 0,
  gamepadY: 0,
  gpInteractHeld: false,
  gpCalmHeld: false,
  touchId: null,
  touchOriginX: 0,
  touchOriginY: 0,
};
const deviceProfile = {
  mobile: window.matchMedia("(max-width: 768px)").matches || window.matchMedia("(pointer: coarse)").matches,
  lowPower: (navigator.hardwareConcurrency || 4) <= 4,
  reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
};
let frame = 0;
let messageTimer = 0;
let cachedStoryPhase = "";

let transition = 1;
let screenShake = 0;
let interactionPulse = 0;
let cinematicTimer = 0;
let cinematicScene = "roomPast";
let stitchGame = null;

const player = {
  x: 72,
  y: 386,
  w: 22,
  h: 38,
  speed: 188,
  facing: 1,
  walk: 0,
};

// Entity pooling for performance
const particlePool = [];
const floatTextPool = [];

for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
  particlePool.push({
    x: 0, y: 0, vx: 0, vy: 0, life: 0,
    color: "", size: 0, active: false
  });
}

for (let i = 0; i < FLOAT_TEXT_POOL_SIZE; i++) {
  floatTextPool.push({
    x: 0, y: 0, text: "", age: 0, life: 0, active: false
  });
}

const requiredItems = ["laptop", "ticket", "notes", "coffee", "projectKey"];

// Audio Manager - Optimized audio handling
class AudioManager {
  constructor() {
    this.masterVolume = 0.7;
    this.musicVolume = 0.5;
    this.sfxVolume = 0.7;
    this.currentBgm = null;
    this.musicFadeTimer = 0;
    this.musicFadeTarget = 0;
    this.soundQueue = [];
    this.audioCtx = null;
    this.loadUserPreferences();
  }

  loadUserPreferences() {
    const saved = localStorage.getItem("audio-prefs");
    if (saved) {
      const prefs = JSON.parse(saved);
      this.masterVolume = prefs.master ?? 0.7;
      this.musicVolume = prefs.music ?? 0.5;
      this.sfxVolume = prefs.sfx ?? 0.7;
    }
  }

  savePreferences() {
    localStorage.setItem("audio-prefs", JSON.stringify({
      master: this.masterVolume,
      music: this.musicVolume,
      sfx: this.sfxVolume,
    }));
  }

  playSound(name, volume = 1) {
    const sfxVolume = this.masterVolume * this.sfxVolume * volume;
    if (sfxVolume <= 0) return;

    // Luôn phát synth (để có “nhạc nền + âm thanh game hiệu ứng khác nhau” thay vì placeholder base64).
    // Nếu element <audio> tồn tại thì vẫn phát song song như một lớp âm phụ.
    try {
      const audio = document.getElementById(`sfx-${name}`);
      if (audio) {
        audio.volume = Math.min(1, sfxVolume * 0.6);
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
    } catch {}

    this.playSynth(name, sfxVolume);
  }

  ensureAudioContext() {
    if (this.audioCtx) return this.audioCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    this.audioCtx = new Ctx();
    return this.audioCtx;
  }

  playSynth(name, volume) {
    // volume: 0..1
    if (volume <= 0 || this.masterVolume <= 0) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = name.includes("hazard") ? "sawtooth" : "triangle";
    const freq = name.includes("ending") ? 220 : name.includes("memory") ? 680 : name.includes("item") ? 540 : name.includes("transition") ? 420 : 300;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.6), t + 0.22);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.06), t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  playMusic(sceneId, fade = false) {
    // Prefer BGM <audio> if exists. Fallback to procedural synth bed.
    const bgmName = `bgm-${sceneId}`;
    const bgm = document.getElementById(bgmName);

    // If muted: avoid generating procedural music.
    if (this.masterVolume <= 0 || this.musicVolume <= 0) {
      if (bgm) bgm.pause();
      return;
    }

    if (!bgm) {
      // Procedural fallback: create a short repeating bed using synth.
      // Use a slightly scene-dependent base frequency.
      const bed = `bed-${sceneId}`;
      // If same bed playing, do nothing.
      if (this.currentBgm === bed) return;
      this.currentBgm = bed;
      // Create multiple quick oscillators to mimic texture.
      this.playSynth(bed, this.masterVolume * this.musicVolume);
      return;
    }

    if (this.currentBgm === bgm) return;
    
    if (fade && this.currentBgm) {
      this.musicFadeTimer = 1;
      this.musicFadeTarget = 0;
    } else if (this.currentBgm) {
      this.currentBgm.volume = 0;
      this.currentBgm.pause();
    }
    
    this.currentBgm = bgm;
    bgm.volume = 0;
    bgm.loop = true;
    bgm.play().catch(() => {}); // Silent fail for mobile restrictions
    this.musicFadeTimer = 1;
    this.musicFadeTarget = this.masterVolume * this.musicVolume;
  }

  updateMusic(dt) {
    if (!this.currentBgm || this.musicFadeTimer <= 0) return;
    
    this.musicFadeTimer -= dt * 2;
    const progress = 1 - this.musicFadeTimer;
    this.currentBgm.volume = this.musicFadeTarget * Math.min(1, progress);
  }

  stopMusic() {
    if (this.currentBgm) {
      this.currentBgm.pause();
      this.currentBgm = null;
    }
  }

  setMasterVolume(vol) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    this.savePreferences();
    if (this.currentBgm) {
      this.currentBgm.volume = this.masterVolume * this.musicVolume;
    }
  }

  setMusicVolume(vol) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    this.savePreferences();
    if (this.currentBgm) {
      this.currentBgm.volume = this.masterVolume * this.musicVolume;
    }
  }

  setSfxVolume(vol) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.savePreferences();
  }
}

const audioManager = new AudioManager();

// Typewriter Dialogue System
class DialogueManager {
  constructor() {
    this.currentText = "";
    this.fullText = "";
    this.displayedText = "";
    this.charIndex = 0;
    this.frameCounter = 0;
    this.frameDelay = 2; // frames per character
    this.isTyping = false;
    this.speakerName = "";
    this.duration = 0;
  }

  setMessage(text, speakerName = "", duration = 240) {
    this.fullText = text;
    this.speakerName = speakerName;
    this.charIndex = 0;
    this.frameCounter = 0;
    this.isTyping = true;
    this.duration = Math.max(duration, Math.ceil(text.length * this.frameDelay));
    this.updateDisplay();
  }

  setMessageInstant(text, speakerName = "") {
    this.fullText = text;
    this.speakerName = speakerName;
    this.charIndex = text.length;
    this.isTyping = false;
    this.displayedText = text;
    this.updateDisplay();
  }

  update(dt) {
    if (!this.isTyping || this.charIndex >= this.fullText.length) {
      this.isTyping = false;
      return;
    }

    this.frameCounter++;
    if (this.frameCounter >= this.frameDelay) {
      this.frameCounter = 0;
      this.charIndex++;
      this.displayedText = this.fullText.substring(0, this.charIndex);
      this.updateDisplay();
    }
  }

  updateDisplay() {
    const dialogueText = document.getElementById("dialogueText");
    const dialogueSpeaker = document.getElementById("dialogueSpeaker");
    const dialogueContainer = document.getElementById("dialogue");

    if (dialogueText) {
      dialogueText.textContent = this.displayedText;
      dialogueText.classList.toggle("typing", this.isTyping);
    }

    if (dialogueSpeaker) {
      dialogueSpeaker.textContent = this.speakerName.toUpperCase();
    }

    if (dialogueContainer) {
      dialogueContainer.classList.toggle("has-more", this.isTyping);
    }
  }

  skip() {
    if (this.isTyping) {
      this.charIndex = this.fullText.length;
      this.displayedText = this.fullText;
      this.isTyping = false;
      this.updateDisplay();
    }
  }
}

const dialogueManager = new DialogueManager();

// Fragment & Echo Tracking System
class NarrativeTracker {
  constructor() {
    this.fragments = new Set();
    this.echoesSaved = new Set();
    this.districts = {
      rain: { name: "THE RAIN DISTRICT", color: "#4fa3ff" },
      library: { name: "THE FLOATING LIBRARY", color: "#9d5aff" },
      apartments: { name: "THE SILENT APARTMENTS", color: "#ffb3b3" },
      void: { name: "THE VOID SEA", color: "#00ffff" },
      mirror: { name: "THE MIRROR CITY", color: "#ffff99" },
      garden: { name: "THE MEMORY GARDEN", color: "#99ff99" },
      core: { name: "ELYSIUM CORE", color: "#d946d9" }
    };
    this.currentDistrict = "rain";
  }

  addFragment(fragmentId) {
    if (!this.fragments.has(fragmentId)) {
      this.fragments.add(fragmentId);
      this.updateUI();
      return true;
    }
    return false;
  }

  addEcho(echoId) {
    if (!this.echoesSaved.has(echoId)) {
      this.echoesSaved.add(echoId);
      this.updateUI();
      return true;
    }
    return false;
  }

  setCurrentDistrict(districtKey) {
    this.currentDistrict = districtKey;
    document.querySelector(".game-panel")?.setAttribute("data-district", districtKey);
    this.updateUI();
  }

  getTrueEndingProgress() {
    const totalEchoes = 7;
    const totalFragments = 21;
    const echosPercentage = (this.echoesSaved.size / totalEchoes) * 100;
    const fragmentsPercentage = (this.fragments.size / totalFragments) * 100;
    const canTrueEnding = this.echoesSaved.size >= 5 && this.fragments.size >= 15;
    return { echosPercentage, fragmentsPercentage, canTrueEnding, echoesSaved: this.echoesSaved.size, fragmentsCollected: this.fragments.size };
  }

  updateUI() {
    const echoCount = document.getElementById("echoCount");
    const fragmentCount = document.getElementById("fragmentCount");
    const sceneLabel = document.getElementById("sceneLabel");

    if (echoCount) {
      echoCount.querySelector(".counter-text").textContent = `Echo ${this.echoesSaved.size}/7`;
    }

    if (fragmentCount) {
      fragmentCount.querySelector(".counter-text").textContent = `Fragment ${this.fragments.size}/21`;
    }

    if (sceneLabel && this.districts[this.currentDistrict]) {
      sceneLabel.querySelector(".scene-text").textContent = this.districts[this.currentDistrict].name;
    }
  }
}

const narrativeTracker = new NarrativeTracker();
const state = {
  scene: "roomPast",
  chapter: 0,
  memories: [],
  items: [],
  completedScenes: [],
  flags: {},
  will: 100,
  lowestWill: 100,
  hazardHits: 0,
  interactions: 0,
  ending: false,
  paused: false,
  difficulty: "normal",
  pressure: 22,
  calmCooldown: 0,
  streak: 0,
  maxStreak: 0,
  storyFlags: {},
  puzzleProgress: {},
  puzzleLayerProgress: {},
  puzzleCheckpoint: {},
  fragments: [],
  hiddenFragments: [],
  hiddenFragmentsCollected: 0,
  echoesHelped: [],
  emotionalMode: "numb",
  finalDecision: null,
  sleeperPhase: 0,
  sleeperEncounterDone: false,
  soundProgress: {},
  selfEchoAccepted: [],
  interactCooldown: 0,
  hazardCooldown: 0,
  fragmentsCollected: 0,
  echoesSaved: 0,
  trueEndingEarned: false,
};

const story = [
  {
    id: "roomPast",
    name: "Căn phòng năm 16",
    floor: 424,
    spawn: { x: 72, y: 386 },
    palette: ["#10172b", "#15112a", "#05070b"],
  prompt: "Năm mười sáu tuổi, hắn ngồi trước chiếc laptop cũ và tin rằng mình có thể tạo ra một nơi cho những kẻ cô độc.",
    objective: "Chạm vào laptop và bản thiết kế đầu tiên.",
    exits: [{ x: 900, y: 348, w: 42, h: 76, to: "city", requires: ["laptop", "firstWorld"] }],
    entities: [
      { kind: "item", id: "laptop", label: "Laptop cũ", x: 238, y: 368, text: "Chiếc laptop nóng ran, quạt kêu như sắp vỡ. Nhưng trong đó là cả vũ trụ đầu tiên của hắn." },
      { kind: "memory", id: "firstWorld", label: "Thế giới đầu tiên", x: 524, y: 338, text: "“Nếu mình tạo ra được một thế giới, liệu có ai đó ngoài kia sẽ bớt cô đơn không?”" },
      { kind: "memory", id: "notMonster", label: "Không phải quái vật", x: 720, y: 356, text: "Elysium sẽ là nơi một người cô độc có thể bước vào và nghĩ: hóa ra mình vẫn thuộc về đâu đó." },
    ],
  },
  {
    id: "city",
    name: "Thành phố",
    floor: 424,
    spawn: { x: 68, y: 386 },
    palette: ["#0b1022", "#161331", "#07090f"],
    prompt: "Thành phố không giết người bằng dao. Nó giết bằng những buổi sáng người ta không còn biết mình tồn tại để làm gì.",
    objective: "Gom ký ức và ghép đúng thứ tự 3 bảng chữ để mở cổng.",
    exits: [
      { x: 8, y: 348, w: 42, h: 76, to: "roomPast" },
      { x: 900, y: 348, w: 42, h: 76, to: "station", requires: ["voices", "bills", "cityGate"] },
    ],
    entities: [
      { kind: "memory", id: "neon", label: "Thành phố neon", x: 170, y: 348, text: "Trong đầu hắn là những thành phố neon, những chuyến tàu xuyên qua mưa điện tử, những quán bar lúc ba giờ sáng." },
      { kind: "memory", id: "voices", label: "Những câu nói", x: 430, y: 336, text: "“Game à?” “Mơ ít thôi.” “Mày nghĩ mày thay đổi được thế giới hả?”" },
      { kind: "memory", id: "bills", label: "Hóa đơn", x: 705, y: 356, text: "Ước mơ vẫn đẹp, nhưng hóa đơn, tiền thuốc và tiền sửa laptop dạy hắn một thứ lạnh hơn." },
      { kind: "echo", id: "echo-burnout", label: "Echo: Burnout", x: 560, y: 386, text: "Tôi đã sống như máy, rồi quên mất mình từng là người." },
      { kind: "hazard", id: "noise1", label: "Mơ ít thôi", x: 310, y: 350, w: 92, h: 54, damage: 6 },
      { kind: "hazard", id: "noise2", label: "Nuôi nổi ai?", x: 610, y: 350, w: 106, h: 54, damage: 6 },
      { kind: "puzzle", id: "cityPuzzleA", puzzle: "cityGate", step: "mua", label: "Bảng MUA", x: 190, y: 362, text: "Mảnh chữ: MUA" },
      { kind: "puzzle", id: "cityPuzzleB", puzzle: "cityGate", step: "it", label: "Bảng IT", x: 470, y: 362, text: "Mảnh chữ: IT" },
      { kind: "puzzle", id: "cityPuzzleC", puzzle: "cityGate", step: "thoi", label: "Bảng THÔI", x: 770, y: 362, text: "Mảnh chữ: THÔI" },
      { kind: "boss", id: "crowdEcho", label: "Đám đông phán xét", x: 842, y: 360, w: 30, h: 44, speed: 88, damage: 9, quote: "Mày phải thành công ngay!" },
    ],
  },
  {
    id: "station",
    name: "Ga đêm",
    floor: 418,
    spawn: { x: 72, y: 380 },
    palette: ["#0a1220", "#171b2c", "#05070c"],
    prompt: "Giữa ga đêm và tiếng loa lạnh, hắn thấy mình như hành khách lỡ chuyến của chính tuổi trẻ.",
    objective: "Giải chuỗi ký hiệu ĐÊM-THỞ-ĐI để mở lối sang cây cầu.",
    exits: [
      { x: 8, y: 340, w: 42, h: 76, to: "city" },
      { x: 908, y: 340, w: 42, h: 76, to: "bridge", requires: ["nightTrain", "ticket", "stationGate"] },
    ],
    entities: [
      { kind: "memory", id: "nightTrain", label: "Chuyến tàu đêm", x: 252, y: 344, text: "Có những linh hồn chỉ dám thở thật khi thành phố đã ngủ." },
      { kind: "memory", id: "driftedChat", label: "Đoạn chat bỏ lửng", x: 542, y: 338, text: "Tin nhắn chưa gửi không làm hắn đỡ cô đơn hơn, nhưng nhắc rằng hắn từng muốn được hiểu." },
      { kind: "echo", id: "echo-lonely", label: "Echo: Loneliness", x: 356, y: 384, text: "Tôi biến mất vì không còn ai nhớ tên thật của mình." },
      { kind: "item", id: "ticket", label: "Tấm vé cũ", x: 760, y: 362, text: "Một tấm vé nhàu nhĩ: đi tiếp không có nghĩa là ổn, chỉ là chưa bỏ cuộc." },
      { kind: "puzzle", id: "stationPuzzleA", puzzle: "stationGate", step: "dem", label: "Biển ĐÊM", x: 196, y: 360, text: "Mảnh ký hiệu: ĐÊM" },
      { kind: "puzzle", id: "stationPuzzleB", puzzle: "stationGate", step: "tho", label: "Biển THỞ", x: 496, y: 350, text: "Mảnh ký hiệu: THỞ" },
      { kind: "puzzle", id: "stationPuzzleC", puzzle: "stationGate", step: "di", label: "Biển ĐI", x: 806, y: 364, text: "Mảnh ký hiệu: ĐI" },
      { kind: "hazard", id: "announcement", label: "Loa thông báo lạnh", x: 382, y: 344, w: 110, h: 52, damage: 8 },
      { kind: "boss", id: "lateTrain", label: "Kẻ trễ chuyến", x: 862, y: 358, w: 28, h: 42, speed: 94, damage: 11, quote: "Mày trễ hết rồi." },
    ],
  },
  {
    id: "bridge",
    name: "Cây cầu",
    floor: 408,
    spawn: { x: 66, y: 370 },
    palette: ["#090b16", "#101827", "#05070b"],
    prompt: "Có những đêm hắn đi rất xa, không phải để đến đâu, mà để rời khỏi cảm giác mắc kẹt trong chính cơ thể mình.",
    objective: "Đứng với những phiên bản cũ của mình, rồi nhặt lại sổ phác thảo.",
    exits: [
      { x: 8, y: 332, w: 38, h: 76, to: "station" },
      { x: 908, y: 332, w: 42, h: 76, to: "factory", requires: ["oldSelf", "notes", "glitchBridge"] },
    ],
    entities: [
      { kind: "memory", id: "mask", label: "Không cần diễn", x: 220, y: 336, text: "Ở cây cầu ấy, lần đầu tiên trong ngày hắn không cần diễn rằng mình ổn." },
      { kind: "memory", id: "oldSelf", label: "Phiên bản cũ", x: 486, y: 318, text: "Một đứa trẻ từng muốn vẽ, một thiếu niên từng muốn viết, một người trẻ từng muốn sống chậm." },
      { kind: "item", id: "notes", label: "Sổ phác thảo", x: 736, y: 352, text: "Những nhân vật chưa có kết thúc. Những góc phố chưa kịp đặt tên. Hắn vẫn nhớ chúng." },
      { kind: "glitchGate", id: "glitchBridge", label: "Reality Stitch", x: 610, y: 344, mode: "seeking", text: "Dùng trạng thái SEEKING để ổn định lối đi." },
      { kind: "hazard", id: "water", label: "Không bắt đầu lại", x: 394, y: 344, w: 126, h: 48, damage: 8 },
    ],
  },
  {
    id: "factory",
    name: "Xưởng tăng ca",
    floor: 416,
    spawn: { x: 72, y: 378 },
    palette: ["#0b0f16", "#191e2a", "#05060a"],
    prompt: "Những ca làm kéo dài đến mức hắn quên mất giấc mơ cũng cần được thở.",
    objective: "Giải bảng điều khiển theo đúng nhịp DỪNG-THỞ-LẠI.",
    exits: [
      { x: 8, y: 338, w: 38, h: 76, to: "bridge" },
      { x: 908, y: 338, w: 42, h: 76, to: "rooftop", requires: ["burnout", "emptyDesk", "factoryGate", "glitchFactory"] },
    ],
    entities: [
      { kind: "memory", id: "burnout", label: "Kiệt sức", x: 292, y: 336, text: "Mệt nhất không phải làm nhiều, mà là làm mãi thứ không còn tin." },
      { kind: "memory", id: "emptyDesk", label: "Bàn làm việc trống", x: 604, y: 328, text: "Chiếc bàn vẫn sáng đèn, chỉ thiếu người từng ngồi đó với trái tim còn nóng." },
      { kind: "echo", id: "echo-regret", label: "Echo: Regret", x: 178, y: 382, text: "Tôi đã chọn an toàn đến mức không còn gì để sống cùng." },
      { kind: "puzzle", id: "factoryPuzzleA", puzzle: "factoryGate", step: "dung", label: "Nút DỪNG", x: 244, y: 364, text: "Bảng điều khiển: DỪNG" },
      { kind: "puzzle", id: "factoryPuzzleB", puzzle: "factoryGate", step: "tho", label: "Nút THỞ", x: 482, y: 362, text: "Bảng điều khiển: THỞ" },
      { kind: "puzzle", id: "factoryPuzzleC", puzzle: "factoryGate", step: "lai", label: "Nút LẠI", x: 722, y: 360, text: "Bảng điều khiển: LẠI" },
      { kind: "glitchGate", id: "glitchFactory", label: "Glitch Core", x: 560, y: 336, mode: "acceptance", text: "Dùng trạng thái ACCEPTANCE để tái dựng lối thoát." },
      { kind: "hazard", id: "overtime", label: "Tăng ca vô hạn", x: 442, y: 350, w: 138, h: 48, damage: 9 },
      { kind: "boss", id: "deadline", label: "Deadline", x: 840, y: 356, w: 30, h: 44, speed: 102, damage: 12, quote: "Không xong thì mày vô dụng." },
    ],
  },
  {
    id: "rooftop",
    name: "Sân thượng",
    floor: 414,
    spawn: { x: 70, y: 376 },
    palette: ["#070a12", "#141520", "#06070b"],
    prompt: "Đêm đó trời mưa. Trên sân thượng, hắn nhìn biển đèn và hỏi mình đã sống vì điều gì.",
    objective: "Đối diện thất bại, nhận ra người cần cứu, rồi giữ lại một chút tỉnh táo.",
    exits: [
      { x: 8, y: 338, w: 38, h: 76, to: "factory" },
      { x: 908, y: 338, w: 42, h: 76, to: "silentApartments", requires: ["failure", "saveSelf", "coffee"] },
    ],
    entities: [
      { kind: "memory", id: "failure", label: "Thất bại", x: 230, y: 332, text: "“Mình thất bại rồi.” Lần đầu tiên, hắn đủ thành thật để nói điều đó với chính mình." },
      { kind: "memory", id: "saveSelf", label: "Người cần cứu", x: 514, y: 330, text: "Điều đau nhất: suốt bao năm qua, người hắn cố cứu chính là bản thân mình." },
      { kind: "item", id: "coffee", label: "Lon cà phê lạnh", x: 782, y: 360, text: "Lon cà phê lạnh ngắt. Không phải phép màu, chỉ là một lý do nhỏ để chưa tắt màn hình." },
      { kind: "hazard", id: "vanish", label: "Biến mất", x: 642, y: 346, w: 92, h: 48, damage: 10 },
    ],
  },
  {
    id: "silentApartments",
    name: "Silent Apartments",
    floor: 418,
    spawn: { x: 72, y: 382 },
    palette: ["#0a0f19", "#171b2a", "#05070b"],
    prompt: "Những căn hộ giống hệt nhau, mỗi cửa phòng là một đời sống suýt biến mất.",
    objective: "Giải sound pattern và Memory Stitch để mở lối tới Void Sea.",
    exits: [
      { x: 8, y: 340, w: 42, h: 76, to: "rooftop" },
      { x: 908, y: 340, w: 42, h: 76, to: "voidSea", requires: ["aptSoundGate", "apartmentStitch"] },
    ],
    entities: [
      { kind: "soundNode", id: "snd-breath", gate: "aptSoundGate", tone: "breath", label: "Hơi thở", x: 230, y: 356 },
      { kind: "soundNode", id: "snd-typing", gate: "aptSoundGate", tone: "typing", label: "Gõ phím", x: 400, y: 356 },
      { kind: "soundNode", id: "snd-knock", gate: "aptSoundGate", tone: "knock", label: "Gõ cửa", x: 570, y: 356 },
      { kind: "soundNode", id: "snd-whisper", gate: "aptSoundGate", tone: "whisper", label: "Thì thầm", x: 740, y: 356 },
      { kind: "stitchTerminal", id: "stitch-apartment", stitchId: "apartmentCore", gate: "apartmentStitch", label: "Memory Stitch Core", x: 520, y: 318 },
      { kind: "hiddenFragment", id: "frag-apartment-photo", label: "Ảnh gia đình vỡ", x: 300, y: 320 },
    ],
  },
  {
    id: "voidSea",
    name: "Void Sea",
    floor: 416,
    spawn: { x: 72, y: 380 },
    palette: ["#06070c", "#0b1120", "#020308"],
    prompt: "Biển đen vô tận. Chỉ còn tiếng nói trong đầu Kai.",
    objective: "Đối thoại với các bản ngã cũ và chấp nhận chúng để mở đường quay lại.",
    exits: [
      { x: 8, y: 338, w: 42, h: 76, to: "silentApartments" },
      { x: 908, y: 338, w: 42, h: 76, to: "roomNow", requires: ["voidGate"] },
    ],
    entities: [
      { kind: "selfEcho", id: "self-child", label: "Kai (16)", x: 250, y: 352, text: "Tôi từng tin có thể tạo ra cả một bầu trời." },
      { kind: "selfEcho", id: "self-broken", label: "Kai (burnout)", x: 500, y: 342, text: "Tôi mệt đến mức muốn biến mất." },
      { kind: "selfEcho", id: "self-now", label: "Kai (hiện tại)", x: 760, y: 356, text: "Tôi chưa ổn, nhưng tôi muốn sống." },
      { kind: "hiddenFragment", id: "frag-void-voicemail", label: "Voicemail chưa gửi", x: 620, y: 312 },
    ],
  },
  {
    id: "roomNow",
    name: "Căn phòng hiện tại",
    floor: 420,
    spawn: { x: 74, y: 382 },
    palette: ["#090b13", "#11131a", "#020306"],
    prompt: "Căn phòng tối vẫn vậy. Folder Project: Elysium nằm im như bia mộ của tuổi trẻ.",
    objective: "Mở lại project khi đã mang đủ ký ức, vật phẩm và ý chí.",
    exits: [{ x: 8, y: 344, w: 38, h: 76, to: "rooftop" }],
    terminal: { x: 748, y: 304, w: 92, h: 88 },
    entities: [
      { kind: "memory", id: "project", label: "Project: Elysium", x: 330, y: 348, text: "Những dòng code cũ, những bản nhạc chưa hoàn thành, những thành phố neon còn dang dở vẫn ở đó." },
      { kind: "memory", id: "pain", label: "Còn đau", x: 590, y: 336, text: "Chỉ cần còn đau, người ta vẫn còn có thể mơ. Chỉ cần còn mơ, Elysium chưa thật sự chết." },
      { kind: "item", id: "projectKey", label: "Build another world", x: 666, y: 372, text: "Không phải chìa khóa thật. Chỉ là câu hắn từng viết lên folder: Build another world." },
    ],
  },
];

const sceneById = Object.fromEntries(story.map((scene) => [scene.id, scene]));
const totalMemoryCount = story.reduce((sum, scene) => sum + scene.entities.filter((entity) => entity.kind === "memory").length, 0);

// Optimized particle creation from pool
function createParticles(x, y, count, color) {
  for (let i = 0; i < count; i++) {
    const available = particlePool.find(p => !p.active);
    if (!available) continue;
    
    const angle = (Math.PI * 2 * i) / count;
    const speed = 140 + Math.random() * 100;
    
    available.x = x;
    available.y = y;
    available.vx = Math.cos(angle) * speed;
    available.vy = Math.sin(angle) * speed;
    available.color = color;
    available.size = 2 + Math.random() * 2;
    available.life = 0.8 + Math.random() * 0.4;
    available.kind = "spark";
    available.active = true;
    particles.push(available);
  }
}

// Optimized float text from pool
function addFloatTextPooled(x, y, text) {
  const available = floatTextPool.find((t) => !t.active);

  // If pool is full: reuse the oldest active float text (prevents unbounded growth / GC)
  if (!available) {
    const oldest = floatTexts[0];
    if (oldest) {
      oldest.x = x;
      oldest.y = y;
      oldest.text = text;
      oldest.age = 0;
      oldest.life = 1;
      oldest.active = true;
      return;
    }
    // Fallback (should be rare)
    floatTexts.push({ x, y, text, age: 0, life: 1, active: true });
    return;
  }

  available.x = x;
  available.y = y;
  available.text = text;
  available.age = 0;
  available.life = 1;
  available.active = true;

  floatTexts.push(available);
}


function resetGame() {
  state.scene = "roomPast";
  state.chapter = 0;
  state.memories = [];
  state.items = [];
  state.completedScenes = [];
  state.flags = {};
  state.will = 100;
  state.lowestWill = 100;
  state.hazardHits = 0;
  state.interactions = 0;
  state.ending = false;
  state.paused = false;
  state.pressure = 22;
  state.calmCooldown = 0;
  state.streak = 0;
  state.maxStreak = 0;
  state.storyFlags = {};
  state.puzzleProgress = {};
  state.puzzleLayerProgress = {};
  state.puzzleCheckpoint = {};
  state.fragments = [];
  state.echoesHelped = [];
  state.emotionalMode = "numb";
  state.finalDecision = null;
  state.sleeperPhase = 0;
  state.sleeperEncounterDone = false;
  state.soundProgress = {};
  state.selfEchoAccepted = [];
  state.interactCooldown = 0;
  state.hazardCooldown = 0;
  if (finalChoiceBox) finalChoiceBox.classList.add("hidden");
  if (restartBtn) restartBtn.classList.remove("hidden");
  if (stayBtn) stayBtn.textContent = "STAY IN ELYSIUM";
  if (returnBtn) returnBtn.textContent = "RETURN TO REALITY";
  overlay.classList.add("hidden");
  setScene("roomPast");
  setMessage(`${GAME_TITLE}. Đi qua ký ức theo từng cảnh. Nhặt vật phẩm, tránh vùng tiếng nói, rồi quay về mở lại Project: Elysium.`, 420);
  audioManager.playMusic("roomPast", true);
  audioManager.playSound("transition");
  saveGame();
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return resetGame();
    const data = JSON.parse(raw);
    state.scene = data.scene || "roomPast";
    state.chapter = data.chapter || 0;
    state.memories = Array.isArray(data.memories) ? data.memories : [];
    state.items = Array.isArray(data.items) ? data.items : [];
    state.completedScenes = Array.isArray(data.completedScenes) ? data.completedScenes : [];
    state.flags = data.flags || {};
    state.will = Math.max(20, Math.min(100, data.will || 100));
    state.lowestWill = Math.max(0, Math.min(100, data.lowestWill || state.will));
    state.hazardHits = data.hazardHits || 0;
    state.interactions = data.interactions || 0;
    state.ending = false;
    state.paused = false;
    state.pressure = Math.max(0, Math.min(100, data.pressure ?? 22));
    state.calmCooldown = 0;
    state.streak = data.streak || 0;
    state.maxStreak = data.maxStreak || state.streak || 0;
    state.storyFlags = data.storyFlags || {};
    state.puzzleProgress = data.puzzleProgress || {};
    state.puzzleLayerProgress = data.puzzleLayerProgress || {};
    state.puzzleCheckpoint = data.puzzleCheckpoint || {};
    state.fragments = Array.isArray(data.fragments) ? data.fragments : [];
    state.echoesHelped = Array.isArray(data.echoesHelped) ? data.echoesHelped : [];
    state.emotionalMode = data.emotionalMode || "numb";
    state.finalDecision = data.finalDecision || null;
    state.sleeperPhase = data.sleeperPhase || 0;
    state.sleeperEncounterDone = !!data.sleeperEncounterDone;
    state.soundProgress = data.soundProgress || {};
    state.selfEchoAccepted = Array.isArray(data.selfEchoAccepted) ? data.selfEchoAccepted : [];
    state.hiddenFragments = Array.isArray(data.hiddenFragments) ? data.hiddenFragments : [];
    state.hiddenFragmentsCollected = typeof data.hiddenFragmentsCollected === "number" ? data.hiddenFragmentsCollected : (state.hiddenFragments?.length || 0);
    setScene(state.scene, true);
    setMessage(currentScene().prompt, 280);
  } catch {
    resetGame();
  }
}

function saveGame() {
  const data = {

    scene: state.scene,
    chapter: state.chapter,
    memories: state.memories,
    items: state.items,
    completedScenes: state.completedScenes,
    flags: state.flags,
    will: state.will,
    lowestWill: state.lowestWill,
    hazardHits: state.hazardHits,
    interactions: state.interactions,
    pressure: state.pressure,
    streak: state.streak,
    maxStreak: state.maxStreak,
    storyFlags: state.storyFlags,
    puzzleProgress: state.puzzleProgress,
    puzzleLayerProgress: state.puzzleLayerProgress,
    puzzleCheckpoint: state.puzzleCheckpoint,
    fragments: state.fragments,
    echoesHelped: state.echoesHelped,
    emotionalMode: state.emotionalMode,
    finalDecision: state.finalDecision,
    sleeperPhase: state.sleeperPhase,
    sleeperEncounterDone: state.sleeperEncounterDone,
    soundProgress: state.soundProgress,
    selfEchoAccepted: state.selfEchoAccepted,
    hiddenFragments: state.hiddenFragments,
    hiddenFragmentsCollected: state.hiddenFragmentsCollected,
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data?.difficulty && DIFFICULTY_PRESETS[data.difficulty]) {
      state.difficulty = data.difficulty;
    }
  } catch {}
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ difficulty: state.difficulty }));
}

function setScene(id, keepSpawn = false) {
  const scene = sceneById[id];
  state.scene = id;
  bossStates.clear();
  if (!keepSpawn) {
    player.x = scene.spawn.x;
    player.y = scene.spawn.y;
  } else {
    player.x = Math.max(20, Math.min(W - 44, player.x || scene.spawn.x));
    player.y = Math.min(scene.floor - player.h, player.y || scene.spawn.y);
  }
  sceneLabel.textContent = scene.name;
  updateHud();
  seedSceneParticles(scene);
  transition = 1;
  cinematicScene = id;
  cinematicTimer = keepSpawn ? 0.4 : 2.6;
  audioManager.playMusic(id, true);
  audioManager.playSound("transition", 0.6);
}

function currentScene() {
  return sceneById[state.scene];
}

function sceneBosses(scene = currentScene()) {
  return scene.entities.filter((entity) => entity.kind === "boss");
}

function bossRuntime(entity) {
  const key = `${state.scene}:${entity.id}`;
  if (!bossStates.has(key)) {
    bossStates.set(key, {
      x: entity.x,
      y: entity.y,
      vx: 0,
      vy: 0,
      attackCooldown: 0,
      quoteCooldown: 0,
    });
  }
  return bossStates.get(key);
}

function updateHud() {
  memoryCount.textContent = `Ký ức ${state.memories.length}/${totalMemoryCount}`;
  willCount.textContent = `Ý chí ${Math.round(state.will)}%`;
  state.lowestWill = Math.min(state.lowestWill, state.will);
}

function storyPhase() {
  if (state.memories.includes("project") && state.memories.includes("pain")) return "QUAY LẠI";
  if (state.memories.includes("failure") || state.memories.includes("saveSelf") || state.memories.includes("burnout")) return "ĐỐI DIỆN";
  if (state.memories.includes("voices") || state.memories.includes("bills") || state.memories.includes("nightTrain")) return "ÁP LỰC";
  return "MƠ ƯỚC";
}

function currentDifficulty() {
  return DIFFICULTY_PRESETS[state.difficulty] || DIFFICULTY_PRESETS.normal;
}

function updateDifficultyButton() {
  const btn = document.getElementById("difficultyBtn");
  if (!btn) return;
  btn.textContent = currentDifficulty().label;
  btn.classList.remove("mode-easy", "mode-hard");
  if (state.difficulty === "easy") btn.classList.add("mode-easy");
  if (state.difficulty === "hard") btn.classList.add("mode-hard");
}

function cycleDifficulty() {
  const order = ["easy", "normal", "hard"];
  const nextIndex = (order.indexOf(state.difficulty) + 1) % order.length;
  state.difficulty = order[nextIndex];
  updateDifficultyButton();
  saveSettings();
  setMessage(`Độ khó hiện tại: ${currentDifficulty().label}`, 140);
}

function clampPressure(value) {
  state.pressure = Math.max(0, Math.min(100, value));
}

function shiftPressure(delta) {
  const positiveScale = state.difficulty === "hard" ? 0.66 : state.difficulty === "easy" ? 0.46 : 0.56;
  const negativeScale = 1.0;
  const adjusted = delta > 0 ? delta * positiveScale : delta * negativeScale;
  clampPressure(state.pressure + adjusted);
}

function onNarrativePickup(entity) {
  collectFragment(entity);
  state.streak += 1;
  state.maxStreak = Math.max(state.maxStreak, state.streak);
  if (state.streak >= 3) {
    const bonus = 2 + Math.min(4, state.streak - 2);
    state.will = Math.min(100, state.will + bonus);
    addFloatText(player.x, player.y - 30, `nhịp sống +${bonus}`);
  }

  if ((entity.id === "voices" || entity.id === "bills") && !state.storyFlags.cityPressureSeen) {
    state.storyFlags.cityPressureSeen = true;
    shiftPressure(-8);
    setMessage("Hắn hiểu nỗi đau gọi được tên sẽ bớt nuốt chửng mình.", 220);
  }
  if ((entity.id === "nightTrain" || entity.id === "ticket") && !state.storyFlags.stationSeen) {
    state.storyFlags.stationSeen = true;
    shiftPressure(-9);
    setMessage("Giữa ga đêm, hắn chọn đi tiếp thay vì trốn trong im lặng.", 220);
  }
  if (entity.id === "oldSelf" && !state.storyFlags.bridgeAnchorSeen) {
    state.storyFlags.bridgeAnchorSeen = true;
    shiftPressure(-10);
    setMessage("Nhặt lại phiên bản cũ của mình, hắn không còn lạc hoàn toàn.", 220);
  }
  if ((entity.id === "failure" || entity.id === "saveSelf") && !state.storyFlags.rooftopBreakSeen) {
    state.storyFlags.rooftopBreakSeen = true;
    shiftPressure(-12);
    setMessage("Khi dám thừa nhận vỡ vụn, hắn bắt đầu có thể thở lại.", 220);
  }
  if ((entity.id === "burnout" || entity.id === "emptyDesk") && !state.storyFlags.factorySeen) {
    state.storyFlags.factorySeen = true;
    shiftPressure(-11);
    setMessage("Hắn thôi tự kết án vì đã mệt sau quá nhiều năm gồng mình.", 220);
  }
  if ((entity.id === "pain" || entity.id === "project") && !state.storyFlags.returnSeen) {
    state.storyFlags.returnSeen = true;
    shiftPressure(-14);
    setMessage("Chỉ cần còn đau, giấc mơ vẫn có đường quay lại.", 240);
  }
}

function collectFragment(entity) {
  const kind = entity.kind === "item" ? "artifact" : "memory";
  if (state.fragments.find((f) => f.id === entity.id)) return;
  state.fragments.push({
    id: entity.id,
    kind,
    scene: state.scene,
    label: entity.label,
  });
}

function updateEmotionalMode() {
  if (state.pressure >= 72 || state.will <= 26) {
    state.emotionalMode = "despair";
    return;
  }
  if (state.echoesHelped.length >= 2 || state.will >= 70) {
    state.emotionalMode = "acceptance";
    return;
  }
  if (state.fragments.length >= 5) {
    state.emotionalMode = "seeking";
    return;
  }
  state.emotionalMode = "numb";
}

function fragmentCountByScene(sceneId) {
  return state.fragments.filter((f) => f.scene === sceneId).length;
}

function setMessage(text, frames = 240, speakerName = "") {
  dialogueManager.setMessage(text, speakerName, frames);
  messageTimer = frames;
}

function has(id) {
  return state.items.includes(id) || state.memories.includes(id) || state.flags[id];
}

function addMemory(entity) {
  if (state.memories.includes(entity.id)) return;
  state.interactions += 1;
  state.memories.push(entity.id);
  onNarrativePickup(entity);
  state.will = Math.min(100, state.will + 5);
  
  // Track fragments
  if (entity.kind === "memory") {
    narrativeTracker.addFragment(entity.id);
    state.fragmentsCollected++;
  }
  
  addFloatText(entity.x, entity.y - 28, "+ ký ức");
  audioManager.playSound("collect-memory", 0.8);
  createParticles(entity.x, entity.y, 6, "#4fe3ff");
  const completion = checkSceneCompletion();
  setMessage(`${entity.label}: ${entity.text}${completion ? " " + completion : ""}`, completion ? 460 : 360, entity.label);
  updateHud();
  saveGame();
}

function addItem(entity) {
  if (state.items.includes(entity.id)) return;
  state.interactions += 1;
  state.items.push(entity.id);
  onNarrativePickup(entity);
  if (entity.id === "coffee") state.will = Math.min(100, state.will + 18);
  if (entity.id === "notes") state.will = Math.min(100, state.will + 10);
  
  // Track fragments
  if (entity.kind === "item") {
    narrativeTracker.addFragment(entity.id);
    state.fragmentsCollected++;
  }
  
  addFloatText(entity.x, entity.y - 28, "+ vật phẩm");
  audioManager.playSound("collect-item", 0.8);
  createParticles(entity.x, entity.y, 8, "#ffd166");
  const completion = checkSceneCompletion();
  setMessage(`${entity.label}: ${entity.text}${completion ? " " + completion : ""}`, completion ? 460 : 360, entity.label);
  updateHud();
  saveGame();
}

function checkSceneCompletion() {
  const scene = currentScene();
  if (state.completedScenes.includes(scene.id)) return "";
  const required = scene.entities.filter((entity) => entity.kind === "memory" || entity.kind === "item");
  const done = required.every((entity) => has(entity.id));
  if (!done) return "";
  state.completedScenes.push(scene.id);
  state.will = Math.min(100, state.will + 8);
  cinematicScene = scene.id;
  cinematicTimer = Math.max(cinematicTimer, 1.2);
  addFloatText(player.x, player.y - 34, "+ cảnh hoàn thành");
  return completionText(scene.id);
}

function completionText(sceneId) {
  return {
    roomPast: "Một phần tuổi trẻ đã sáng lại.",
    city: "Những câu nói vẫn đau, nhưng chúng không còn là sự thật duy nhất.",
    station: "Giữa ga đêm, hắn thôi đứng yên ở sân chờ của tuyệt vọng.",
    bridge: "Hắn nhặt lại những phiên bản cũ thay vì bỏ chúng lại trên cầu.",
    factory: "Hắn nhận ra kiệt sức không phải lỗi của linh hồn biết mơ.",
    rooftop: "Đêm vẫn lạnh, nhưng hắn đã biết người cần được cứu là ai.",
    roomNow: "Project đã đủ mảnh để được mở lại.",
  }[sceneId] || "";
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function distanceToPlayer(entity) {
  const px = player.x + player.w / 2;
  const py = player.y + player.h / 2;
  return Math.hypot(px - entity.x, py - entity.y);
}

function playerRect() {
  return { x: player.x, y: player.y, w: player.w, h: player.h };
}

function nearestInteractive() {
  const scene = currentScene();
  const candidates = [];
  const assistRadius = deviceProfile.mobile ? 72 : 58;
  const visionOn = input.has(ECHO_VISION_KEY);
  for (const entity of scene.entities) {
    if ((entity.kind === "memory" && state.memories.includes(entity.id)) || (entity.kind === "item" && state.items.includes(entity.id))) continue;
    if (entity.kind === "hiddenFragment" && !visionOn) continue;
    if (entity.kind === "hazard" || entity.kind === "boss") continue;
    if (distanceToPlayer(entity) < assistRadius) candidates.push(entity);
  }
  if (scene.terminal && rectsOverlap(playerRect(), scene.terminal)) {
    candidates.push({ kind: "terminal", id: "terminal", label: "Project: Elysium", x: scene.terminal.x + 40, y: scene.terminal.y + 30 });
  }
  candidates.sort((a, b) => distanceToPlayer(a) - distanceToPlayer(b));
  return candidates[0] || null;
}

function interact() {
  if (state.ending || state.interactCooldown > 0 || stitchGame) return;
  state.interactCooldown = INTERACT_COOLDOWN;
  interactionPulse = 1;
  const target = nearestInteractive();
  if (!target) {
    setMessage(currentScene().objective, 150);
    return;
  }
  if (target.kind === "memory") addMemory(target);
  if (target.kind === "item") addItem(target);
  if (target.kind === "puzzle") interactPuzzle(target);
  if (target.kind === "stitchTerminal") startStitchGame(target);
  if (target.kind === "soundNode") interactSoundNode(target);
  if (target.kind === "selfEcho") interactSelfEcho(target);
  if (target.kind === "hiddenFragment") collectHiddenFragment(target);
  if (target.kind === "glitchGate") interactGlitchGate(target);
  if (target.kind === "echo") interactEcho(target);
  if (target.kind === "npc") {
    state.interactions += 1;
    state.will = Math.max(0, state.will - 2);
    updateHud();
    setMessage(target.text, 230);
  }
  if (target.kind === "terminal") openTerminal();
}

function collectHiddenFragment(entity) {
  if (state.flags[entity.id]) return;
  state.flags[entity.id] = true;

  // Track hidden fragments separately for True Ending gating
  state.hiddenFragments.push(entity.id);
  state.hiddenFragmentsCollected = Math.min(99, state.hiddenFragments.length);

  // Keep existing behavior: hidden fragments still count as “memory fragment” lore for fragments UI
  collectFragment({ ...entity, kind: "memory" });
  state.will = Math.min(100, state.will + 3);
  createParticles(entity.x, entity.y, 10, "#8ff2ff");
  setMessage(`Echo Vision phát hiện: ${entity.label}.`, 170);
  updateHud();
  saveGame();
}

function interactSoundNode(entity) {
  const gate = entity.gate;
  if (state.flags[gate]) {
    setMessage("Âm thanh đã được đồng bộ.", 120);
    return;
  }
  const sequence = SOUND_PATTERNS.aptSound;
  const progress = state.soundProgress[gate] || 0;
  const expected = sequence[progress];
  if (entity.tone === expected) {
    const next = progress + 1;
    state.soundProgress[gate] = next;
    audioManager.playSound("collect-memory", 0.35);
    addFloatText(entity.x, entity.y - 24, `${next}/${sequence.length}`);
    if (next >= sequence.length) {
      state.flags[gate] = true;
      state.soundProgress[gate] = 0;
      setMessage("Sound gate đã mở. Các căn hộ bắt đầu phát ra âm thanh thật.", 220);
      shiftPressure(-9);
    } else {
      setMessage("Đúng nhịp âm thanh.", 90);
    }
  } else {
    state.soundProgress[gate] = 0;
    shiftPressure(3);
    setMessage("Sai nhịp. Hãy nghe lại pattern.", 140);
  }
  saveGame();
}

function interactSelfEcho(entity) {
  if (state.selfEchoAccepted.includes(entity.id)) {
    setMessage(`${entity.label}: "Mình vẫn ở đây."`, 140);
    return;
  }
  state.selfEchoAccepted.push(entity.id);
  shiftPressure(-10);
  state.will = Math.min(100, state.will + 5);
  setMessage(`${entity.label}: "${entity.text}"`, 210);
  if (state.selfEchoAccepted.length >= 3) {
    state.flags.voidGate = true;
    setMessage("Kai chấp nhận mọi phiên bản của mình. Cánh cửa trở về mở ra.", 240);
  }
  saveGame();
}

function interactGlitchGate(entity) {
  if (state.flags[entity.id]) {
    setMessage(`${entity.label}: lối đã ổn định.`, 120);
    return;
  }
  if (state.emotionalMode !== entity.mode) {
    setMessage(`${entity.label}: cần trạng thái ${entity.mode.toUpperCase()} để mở đường.`, 200);
    return;
  }
  state.flags[entity.id] = true;
  state.will = Math.min(100, state.will + 4);
  shiftPressure(-8);
  createParticles(entity.x, entity.y, 16, "#ff5f8f");
  setMessage(`${entity.label}: reality glitch đã được khâu lại.`, 220);
  updateHud();
  saveGame();
}

function startStitchGame(entity) {
  if (state.flags[entity.gate]) {
    setMessage("Memory Stitch đã hoàn thành ở khu vực này.", 120);
    return;
  }
  const sequence = STITCH_PUZZLES[entity.stitchId];
  if (!sequence) return;
  stitchGame = {
    gate: entity.gate,
    stitchId: entity.stitchId,
    sequence,
    progress: 0,
    dragging: false,
    completed: false,
    nodes: [
      { id: "thread-a", x: 320, y: 200 },
      { id: "thread-b", x: 560, y: 170 },
      { id: "thread-c", x: 440, y: 290 },
      { id: "thread-d", x: 660, y: 280 },
    ],
    trail: [],
  };
  setMessage("Memory Stitch: kéo nối các mảnh theo đúng nhịp ký ức.", 200);
}

function handleStitchPointer(type, px, py) {
  if (!stitchGame) return false;
  const localX = (px / canvas.clientWidth) * canvas.width;
  const localY = (py / canvas.clientHeight) * canvas.height;
  if (type === "down") {
    stitchGame.dragging = true;
    stitchGame.trail = [{ x: localX, y: localY }];
    return true;
  }
  if (type === "move" && stitchGame.dragging) {
    stitchGame.trail.push({ x: localX, y: localY });
    const nextId = stitchGame.sequence[stitchGame.progress];
    const nextNode = stitchGame.nodes.find((n) => n.id === nextId);
    if (nextNode && Math.hypot(localX - nextNode.x, localY - nextNode.y) < 34) {
      stitchGame.progress += 1;
      addFloatText(nextNode.x - 6, nextNode.y - 12, `${stitchGame.progress}/${stitchGame.sequence.length}`);
      if (stitchGame.progress >= stitchGame.sequence.length) {
        state.flags[stitchGame.gate] = true;
        shiftPressure(-11);
        state.will = Math.min(100, state.will + 6);
        setMessage("Memory Stitch hoàn tất. Một đường mới đã được tái tạo.", 220);
        stitchGame = null;
        saveGame();
      }
    }
    return true;
  }
  if (type === "up") {
    if (stitchGame && !stitchGame.completed && stitchGame.progress < stitchGame.sequence.length) {
      stitchGame.progress = 0;
      stitchGame.trail = [];
      setMessage("Đường khâu đứt đoạn. Hãy kéo liền mạch.", 120);
    }
    if (stitchGame) stitchGame.dragging = false;
    return true;
  }
  return false;
}

function interactEcho(entity) {
  if (state.echoesHelped.includes(entity.id)) {
    setMessage(`${entity.label}: "Cảm ơn vì đã lắng nghe."`, 160, entity.label);
    return;
  }
  const need = 2 + Math.min(3, state.echoesHelped.length);
  const inScene = fragmentCountByScene(state.scene);
  if (inScene < need) {
    setMessage(`${entity.label}: "Hãy tìm thêm ${need - inScene} mảnh ký ức ở khu vực này."`, 220, entity.label);
    return;
  }
  state.echoesHelped.push(entity.id);
  narrativeTracker.addEcho(entity.id);
  state.echoesSaved++;
  state.will = Math.min(100, state.will + 9);
  shiftPressure(-16);
  createParticles(entity.x, entity.y, 14, "#4fe3ff");
  addFloatText(entity.x - 8, entity.y - 26, "Echo healed");
  setMessage(`${entity.label}: "${entity.text}"`, 280, "ECHO");
  updateHud();
  saveGame();
}

function interactPuzzle(entity) {
  const puzzleId = entity.puzzle;
  const cfg = PUZZLES[puzzleId];
  if (!cfg) return;
  if (state.flags[puzzleId]) {
    const lastLayer = cfg.layers[cfg.layers.length - 1];
    setMessage(`Ổ khóa đã mở. ${lastLayer.hint}`, 150);
    return;
  }
  const layerIndex = state.puzzleLayerProgress[puzzleId] || 0;
  const layer = cfg.layers[Math.min(layerIndex, cfg.layers.length - 1)];
  const current = state.puzzleProgress[puzzleId] || [];
  const expected = layer.sequence[current.length];
  if (entity.step === expected) {
    current.push(entity.step);
    state.puzzleProgress[puzzleId] = current;
    audioManager.playSound("collect-memory", 0.45);
    addFloatText(entity.x - 8, entity.y - 24, `${current.length}/${layer.sequence.length}`);
    if (current.length === layer.sequence.length) {
      const nextLayer = layerIndex + 1;
      state.puzzleProgress[puzzleId] = [];
      state.puzzleCheckpoint[puzzleId] = nextLayer;
      if (nextLayer >= cfg.layers.length) {
        state.flags[puzzleId] = true;
        state.will = Math.min(100, state.will + 8);
        shiftPressure(-12);
        setMessage(`Bạn đã mở khóa lối đi. ${layer.hint}`, 220);
      } else {
        state.puzzleLayerProgress[puzzleId] = nextLayer;
        state.will = Math.min(100, state.will + 4);
        setMessage(`Đã qua tầng ${nextLayer}/${cfg.layers.length}. Checkpoint lưu.`, 220);
      }
      createParticles(entity.x, entity.y, 12, "#4fe3ff");
    } else {
      setMessage(`Đúng nhịp (${current.length}/${layer.sequence.length}).`, 90);
    }
  } else {
    const checkpoint = state.puzzleCheckpoint[puzzleId] || 0;
    state.puzzleLayerProgress[puzzleId] = Math.max(0, checkpoint);
    state.puzzleProgress[puzzleId] = [];
    state.streak = 0;
    state.will = Math.max(0, state.will - 3);
    shiftPressure(4);
    audioManager.playSound("hazard-hit", 0.4);
    setMessage(`Sai thứ tự. Trở về checkpoint tầng ${checkpoint}. Gợi ý: ${layer.hint}`, 210);
  }
  updateHud();
  saveGame();
}

function openTerminal() {
  const missing = [];
  if (state.memories.length < totalMemoryCount) missing.push(`${totalMemoryCount - state.memories.length} ký ức`);
  for (const item of requiredItems) {
    if (!state.items.includes(item)) missing.push(itemLabel(item));
  }
  if (state.will < 40) missing.push("ý chí tối thiểu 40%");
  if (missing.length) {
    setMessage(`Project chưa mở được. Còn thiếu: ${missing.join(", ")}.`, 280);
    return;
  }
  state.ending = true;
  state.finalDecision = null;
  if (!state.sleeperEncounterDone) {
    state.sleeperPhase = 0;
    runSleeperPhase();
  } else {
    showFinalDecision();
  }
  overlay.classList.remove("hidden");
  saveGame();
}

function runSleeperPhase(choice) {
  audioManager.playSound("transition", 0.7);
  if (restartBtn) restartBtn.classList.add("hidden");
  if (finalChoiceBox) finalChoiceBox.classList.remove("hidden");
  if (state.sleeperPhase === 0) {
    endingTitle.textContent = "THE SLEEPER";
    endingText.textContent = "Aether: \"Ta tạo ELYSIUM để không biến mất một mình.\"";
    if (stayBtn) stayBtn.textContent = "Đồng cảm với Aether";
    if (returnBtn) returnBtn.textContent = "Phản đối và chất vấn";
    return;
  }
  if (state.sleeperPhase === 1) {
    endingTitle.textContent = "PHASE II - IDENTITY";
    endingText.textContent = choice === "stay"
      ? "Aether: \"Nếu quên đau, con người còn là chính mình không?\""
      : "Aether: \"Nếu giữ đau, con người có sống nổi không?\"";
    if (stayBtn) stayBtn.textContent = "Ký ức quan trọng hơn tự do";
    if (returnBtn) returnBtn.textContent = "Tự do quan trọng hơn an toàn";
    return;
  }
  if (state.sleeperPhase === 2) {
    endingTitle.textContent = "PHASE III - COLLAPSE";
    endingText.textContent = "ELYSIUM bắt đầu nứt vỡ. Kai phải chọn một thế giới để tiếp tục tồn tại.";
    if (stayBtn) stayBtn.textContent = "STAY IN ELYSIUM";
    if (returnBtn) returnBtn.textContent = "RETURN TO REALITY";
  }
}

function showFinalDecision() {
  endingTitle.textContent = "THE SLEEPER AWAITS";
  endingText.textContent = "ELYSIUM mở ra trước mắt Kai. Ở lại thiên đường dịu dàng, hay quay lại hiện thực lạnh lẽo nhưng thật?";
  if (restartBtn) restartBtn.classList.add("hidden");
  if (finalChoiceBox) finalChoiceBox.classList.remove("hidden");
  if (stayBtn) stayBtn.textContent = "STAY IN ELYSIUM";
  if (returnBtn) returnBtn.textContent = "RETURN TO REALITY";
}

function resolveFinalChoice(decision) {
  if (!state.sleeperEncounterDone) {
    state.sleeperPhase += 1;
    if (state.sleeperPhase < 3) {
      runSleeperPhase(decision);
      saveGame();
      return;
    }
    state.sleeperEncounterDone = true;
  }
  state.finalDecision = decision;
  if (finalChoiceBox) finalChoiceBox.classList.add("hidden");
  if (restartBtn) restartBtn.classList.remove("hidden");
  audioManager.playSound("ending", 0.8);
  const ending = buildEnding();
  endingTitle.textContent = ending.title;
  endingText.textContent = ending.text;
  saveGame();
}

function buildEnding() {
  const score = endingScore();
  const narrativeProgress = narrativeTracker.getTrueEndingProgress();
  
  // TRUE ENDING - Available when player saves enough echoes and collects all hidden fragments
  const hiddenRequired = 2;
  const canTrue = narrativeProgress.canTrueEnding && state.hiddenFragmentsCollected >= hiddenRequired;
  if (canTrue && state.finalDecision === "return") {
    return {
      title: "Build Another World (TRUE ENDING)",
      text: `Kai không chỉ rời khỏi ELYSIUM. Anh mang theo ký ức của những Echoes đã bị cứu: cô gái chờ tàu, họa sĩ mất màu, dev kiệt sức, bóng ma tự thương, khuôn mặt quên, bông hoa biến mất... Mười bảy năm, từng sự tồn tại đã được công nhân. Anh không tạo lại ELYSIUM.\n\nAnh xây một thế giới khác.\n\nKhông phải nơi trốn. Mà nơi nhớ. Nơi những con người cô độc được nhìn thấy.\n\n"Cho những người cố gắng sống im lặng."`,
    };
  }
  
  if (state.finalDecision === "stay") {
    return {
      title: "Stay - Dream Loop",
      text: `Kai ở lại ELYSIUM, nơi nỗi đau được làm mềm và ký ức không còn cắn xé. Cậu được yên, nhưng là một sự yên tĩnh không có bình minh. Mọi thứ dịu dàng, và cũng không hoàn toàn thật.`,
    };
  }
  if (state.finalDecision === "return") {
    return {
      title: score >= 92 ? "Return - Build Another World" : "Return - First Breath",
      text: score >= 92
        ? `Kai xóa lõi ELYSIUM, đưa các Echoes về ký ức nguyên thủy và quay lại đời thực. Không phép màu, không đường tắt, chỉ có một quyết định: sống tiếp và tự tay xây một thế giới tốt hơn.`
        : `Kai rời ELYSIUM trong trạng thái còn nhiều vết nứt. Đời thực không dịu dàng hơn, nhưng lần đầu tiên cậu không còn trốn khỏi nó.`,
    };
  }
  if (score >= 110) {
    return {
      title: "Tái sinh",
      text: `Hắn không chỉ mở lại Elysium. Hắn viết tiếp nó với một trái tim đã đi qua bão tố và còn biết dịu lại. Thành phố vẫn lạnh, nhưng lần này hắn có lửa của riêng mình. Kết thúc: Tái sinh.`,
    };
  }
  if (score >= 92) {
    return {
      title: "Giấc mơ quay lại",
      text: `Hắn mở Project: Elysium khi vẫn còn ${Math.round(state.will)}% ý chí. Không phải vì đã hết đau, mà vì đã hiểu vết đau ấy là bằng chứng trái tim mình chưa hóa đá. Thành phố vẫn lạnh, nhưng trong căn phòng nhỏ, một thế giới bắt đầu thở lại. Kết thúc: Quay lại.`,
    };
  }
  if (score >= 74) {
    return {
      title: "Một ánh đèn nhỏ",
      text: `Code, nhạc, nhân vật và những thành phố neon hiện lên như chưa từng trách hắn vì đã bỏ đi. Lần này hắn không tạo Elysium để trốn khỏi đời thật, mà để giữ lại phần cuối cùng còn sống trong mình. Kết thúc: Đủ sáng để đi tiếp.`,
    };
  }
  if (score >= 58) {
    return {
      title: "Mong manh nhưng thật",
      text: `Hắn vẫn run tay khi mở project, nhưng đã không quay lưng thêm lần nào nữa. Từng dòng code là một bước nhỏ khỏi vực tối. Kết thúc: Mong manh.`,
    };
  }
  return {
    title: "Tan vỡ",
    text: `Kai quay về hiện thực, nhưng nỗi đau vẫn dày như mưa đêm. Cậu chưa ổn, chưa thắng, chưa sáng. Nhưng lần đầu tiên, cậu chọn sống tiếp giữa một thế giới chưa hề dịu dàng.`,
  };
}

function endingScore() {
  const memoryScore = (state.memories.length / totalMemoryCount) * 35;
  const sceneScore = (state.completedScenes.length / story.length) * 25;
  const willScore = state.will * 0.3;
  const resilienceBonus = Math.max(0, 10 - state.hazardHits);
  const pressureBonus = Math.max(0, 10 - state.pressure * 0.1);
  const rhythmBonus = Math.min(8, state.maxStreak * 1.25);
  const loreBonus = (state.memories.includes("saveSelf") ? 4 : 0) + (state.memories.includes("pain") ? 4 : 0);
  const puzzleMastery = Object.keys(state.flags).filter((k) => k.endsWith("Gate") && state.flags[k]).length * 3;
  
  // TRUE ENDING BONUSES
  const echoBonus = narrativeTracker.echoesSaved.size * 8; // Up to 56 points for 7 echoes
  const fragmentBonus = Math.min(state.fragmentsCollected * 2, 42); // Up to 42 points for fragments
  const narrativeProgress = narrativeTracker.getTrueEndingProgress();
  const trueEndingMultiplier = narrativeProgress.canTrueEnding ? 1.15 : 1.0; // 15% bonus if can achieve true ending
  
  const baseScore = memoryScore + sceneScore + willScore + resilienceBonus + pressureBonus + rhythmBonus + loreBonus + puzzleMastery + currentDifficulty().scoreBonus;
  const finalScore = (baseScore + echoBonus + fragmentBonus) * trueEndingMultiplier;
  
  if (narrativeProgress.canTrueEnding) {
    state.trueEndingEarned = true;
  }
  
  return Math.round(finalScore);
}

function itemLabel(id) {
  return {
    laptop: "laptop cũ",
    ticket: "tấm vé cũ",
    notes: "sổ phác thảo",
    coffee: "lon cà phê",
    projectKey: "dòng Build another world",
  }[id] || id;
}

function update(dt) {
  if (state.ending || state.paused) return;
  if (stitchGame) {
    interactionPulse = Math.max(0, interactionPulse - dt * 2.4);
    cinematicTimer = Math.max(0, cinematicTimer - dt);
    updateFloatTexts(dt);
    // stitch overlay: không cần cập nhật cache target
    frame += 1;
    return;
  }

  pollGamepad();
  frame += 1;
  updateNearestTargetCache();

  transition = Math.max(0, transition - dt * 1.8);
  screenShake = Math.max(0, screenShake - dt * 18);
  interactionPulse = Math.max(0, interactionPulse - dt * 2.4);
  cinematicTimer = Math.max(0, cinematicTimer - dt);
  audioManager.updateMusic(dt);
  dialogueManager.update(dt);
  state.interactCooldown = Math.max(0, state.interactCooldown - 1);
  state.hazardCooldown = Math.max(0, state.hazardCooldown - 1);
  const scene = currentScene();
  movePlayer(dt, scene);
  updateHazards(scene);
  updateBosses(scene, dt);
  updateExits(scene);
  updateNarrativePressure(dt, scene);
  updateEmotionalMode();
  updateResolve(dt, scene);
  updateCalmFocus(dt, scene);
  updateParticles(dt, scene);
  updateFloatTexts(dt);
  if (messageTimer > 0) {
    messageTimer -= 1;
  } else {
    updatePrompt();
  }
  if (state.will <= 0) badEnding();
}

function updateNarrativePressure(dt, scene) {
  const basePressure = SCENE_PRESSURE[scene.id] || 0;
  const stressScale = state.difficulty === "hard" ? 1.08 : state.difficulty === "easy" ? 0.82 : 0.95;
  const target = Math.max(0, Math.min(100, 28 + basePressure * 0.78 + state.hazardHits * 0.72));

  const rising = target > state.pressure;
  const isIdle = !input.has("arrowleft") && !input.has("arrowright") && !input.has("arrowup") && !input.has("arrowdown") && !input.has("a") && !input.has("d") && !input.has("w") && !input.has("s") && !input.has(" ") && !input.has("e");
  const isCalming = input.has("f");

  const riseK = rising ? 0.17 : 0.0;
  const fallWhenIdle = 0.34;
  const fallWhenMoving = 0.22;
  const calmFallBoost = isCalming ? 1.3 : 1;

  const fallK = !rising ? (isIdle ? fallWhenIdle : fallWhenMoving) * calmFallBoost : 0.0;
  const driftK = rising ? riseK : fallK;
  const drift = (target - state.pressure) * dt * driftK * stressScale;
  shiftPressure(drift);

  if (state.calmCooldown > 0) state.calmCooldown = Math.max(0, state.calmCooldown - dt);
}

function updateCalmFocus(dt, scene) {
  if (input.has("f") && state.calmCooldown <= 0 && !state.ending) {
    const canFocus = scene.id !== "city" || state.memories.includes("voices");
    if (canFocus) {
      const restore = (4.6 + Math.max(0, (55 - state.pressure) * 0.07)) * dt * currentDifficulty().regenScale;
      state.will = Math.min(100, state.will + restore);
      clampPressure(state.pressure - 17 * dt);
      if (frame % 7 === 0) addFloatText(player.x - 6, player.y - 20, "giữ lại hơi thở");
      updateHud();
      return;
    }
  }
}

function updateResolve(dt, scene) {
  const isSafeRoom = scene.id === "roomPast" || scene.id === "roomNow";
  const hasInnerReason = state.memories.includes("saveSelf") || state.memories.includes("pain");
  if (isSafeRoom && hasInnerReason && state.will < 100) {
    const resolveBoost = 2.5 + Math.max(0, (35 - state.pressure) * 0.04);
    state.will = Math.min(100, state.will + resolveBoost * dt * currentDifficulty().regenScale);
    updateHud();
  }
}

function movePlayer(dt, scene) {
  let dx = 0;
  let dy = 0;
  if (input.has("arrowleft") || input.has("a")) dx -= 1;
  if (input.has("arrowright") || input.has("d")) dx += 1;
  if (input.has("arrowup") || input.has("w")) dy -= 1;
  if (input.has("arrowdown") || input.has("s")) dy += 1;
  dx += controlState.touchX + controlState.gamepadX;
  dy += controlState.touchY + controlState.gamepadY;
  if (dx || dy) {
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
    const pressureSlow = Math.max(0.82, 1 - state.pressure * 0.0015);
    player.x += dx * player.speed * dt * pressureSlow;
    player.y += dy * player.speed * dt * pressureSlow;
    player.walk += dt * 12;
    if (dx) player.facing = Math.sign(dx);
  }
  player.x = Math.max(10, Math.min(W - player.w - 10, player.x));
  player.y = Math.max(220, Math.min(scene.floor - player.h, player.y));
}

function pollGamepad() {
  const gp = navigator.getGamepads ? navigator.getGamepads()[0] : null;
  if (!gp) {
    controlState.gamepadX = 0;
    controlState.gamepadY = 0;
    controlState.gpInteractHeld = false;
    controlState.gpCalmHeld = false;
    return;
  }
  const deadzone = 0.2;
  const ax = Math.abs(gp.axes[0] || 0) > deadzone ? gp.axes[0] : 0;
  const ay = Math.abs(gp.axes[1] || 0) > deadzone ? gp.axes[1] : 0;
  controlState.gamepadX = ax;
  controlState.gamepadY = ay;

  const interactPressed = !!gp.buttons[0]?.pressed;
  if (interactPressed && !controlState.gpInteractHeld) interact();
  controlState.gpInteractHeld = interactPressed;

  const calmPressed = !!gp.buttons[2]?.pressed;
  if (calmPressed) input.add("f");
  if (!calmPressed && controlState.gpCalmHeld) input.delete("f");
  controlState.gpCalmHeld = calmPressed;

  const visionPressed = !!gp.buttons[3]?.pressed;
  if (visionPressed) input.add(ECHO_VISION_KEY);
  if (!visionPressed) input.delete(ECHO_VISION_KEY);
}

function updateHazards(scene) {
  for (const entity of scene.entities) {
    if (entity.kind !== "hazard") continue;
    if (rectsOverlap(playerRect(), entity) && state.hazardCooldown <= 0) {
      state.hazardCooldown = 54;
      const damage = hazardDamage(entity);
      state.hazardHits += 1;
      state.streak = 0;
      shiftPressure(6);
      state.calmCooldown = 1.2;
      screenShake = Math.min(8, screenShake + 3);
      state.will = Math.max(0, state.will - damage);
      audioManager.playSound("hazard-hit", 0.75);
      addFloatText(player.x, player.y - 16, `-${damage} ý chí`);
      setMessage(`Tiếng nói: “${entity.label}”`, 110);
      updateHud();
    }
  }
}

function updateBosses(scene, dt) {
  const px = player.x + player.w * 0.5;
  const py = player.y + player.h * 0.5;
  const predictedX = px + (controlState.gamepadX + (input.has("d") ? 1 : 0) - (input.has("a") ? 1 : 0)) * 18;
  const predictedY = py + (controlState.gamepadY + (input.has("s") ? 1 : 0) - (input.has("w") ? 1 : 0)) * 18;
  for (const entity of scene.entities) {
    if (entity.kind !== "boss") continue;
    const rt = bossRuntime(entity);
    const phase = state.will > 72 ? 1 : state.will > 42 ? 2 : 3;
    const speed = (entity.speed || 88) * 0.56;
    const baseDx = predictedX - rt.x;
    const baseDy = predictedY - rt.y;
    const baseDist = Math.max(1, Math.hypot(baseDx, baseDy));
    let tx = predictedX;
    let ty = predictedY;

    if (phase === 2) {
      // Orbit cut-off: boss runs to flank position instead of direct chase.
      const orbitAngle = Math.atan2(baseDy, baseDx) + Math.PI / 2;
      tx = predictedX + Math.cos(orbitAngle) * 46;
      ty = predictedY + Math.sin(orbitAngle) * 32;
    } else if (phase === 3) {
      // Ambush line: boss targets a point ahead of player direction.
      const dirX = Math.sign(controlState.gamepadX + (input.has("d") ? 1 : 0) - (input.has("a") ? 1 : 0));
      const dirY = Math.sign(controlState.gamepadY + (input.has("s") ? 1 : 0) - (input.has("w") ? 1 : 0));
      tx = predictedX + dirX * 58;
      ty = predictedY + dirY * 58;
    }
    if (scene.id === "city") {
      ty += Math.sin(frame / 18 + rt.x * 0.01) * 18;
    }
    if (scene.id === "station") {
      tx += Math.sin(frame / 14) * 24;
    }
    if (scene.id === "factory") {
      ty += Math.sign(Math.sin(frame / 20 + rt.y * 0.01)) * 20;
    }

    const dx = tx - rt.x;
    const dy = ty - rt.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    rt.vx = (dx / dist) * speed;
    rt.vy = (dy / dist) * speed;
    rt.x += rt.vx * dt;
    rt.y += rt.vy * dt;
    rt.x = Math.max(24, Math.min(W - 34, rt.x));
    rt.y = Math.max(244, Math.min(scene.floor - 40, rt.y));
    rt.attackCooldown = Math.max(0, rt.attackCooldown - dt);
    rt.quoteCooldown = Math.max(0, rt.quoteCooldown - dt);

    const body = { x: rt.x - 10, y: rt.y - 18, w: entity.w || 30, h: entity.h || 44 };
    if (rectsOverlap(playerRect(), body) && rt.attackCooldown <= 0) {
      rt.attackCooldown = 1.05;
      const phaseMultiplier = phase === 3 ? 1.08 : phase === 2 ? 1.03 : 0.96;
      const damage = Math.max(2, Math.round((entity.damage || 9) * 0.72 * phaseMultiplier * currentDifficulty().hazardScale));
      state.hazardHits += 1;
      state.streak = 0;
      state.will = Math.max(0, state.will - damage);
      screenShake = Math.min(10, screenShake + 4);
      audioManager.playSound("hazard-hit", 0.92);
      addFloatText(player.x - 6, player.y - 16, `BOSS -${damage}`);
      if (rt.quoteCooldown <= 0) {
        setMessage(`"${entity.quote || entity.label}"`, 120);
        rt.quoteCooldown = 3.4;
      }
      updateHud();
    }
  }
}

function hazardDamage(entity) {
  let damage = entity.damage;
  if ((entity.id === "noise1" || entity.id === "noise2") && state.memories.includes("voices")) damage *= 0.55;
  if (entity.id === "water" && state.memories.includes("oldSelf")) damage *= 0.55;
  if (entity.id === "vanish" && state.memories.includes("saveSelf")) damage *= 0.5;
  if (state.completedScenes.includes(currentScene().id)) damage *= 0.8;
  if (state.hazardHits >= 3) damage *= 0.85;
  if (state.will <= 35) damage *= 0.75;
  damage *= 1 + state.pressure * 0.0045;
  damage *= currentDifficulty().hazardScale;
  return Math.max(2, Math.round(damage));
}

function updateExits(scene) {
  for (const exit of scene.exits) {
    if (!rectsOverlap(playerRect(), exit)) continue;
    const missing = (exit.requires || []).filter((id) => !has(id));
    if (missing.length) {
      player.x += exit.x < 100 ? 26 : -26;
      setMessage(`Chưa thể rời cảnh này. Còn thiếu: ${missing.map(readableGoal).join(", ")}.`, 190);
      return;
    }
    setScene(exit.to);
    setMessage(currentScene().prompt, 280);
    saveGame();
    return;
  }
}

function readableGoal(id) {
  if (id === "cityGate") return "mở khóa câu đố thành phố";
  if (id === "stationGate") return "mở khóa câu đố ga đêm";
  if (id === "factoryGate") return "mở khóa câu đố xưởng";
  if (id === "glitchBridge") return "ổn định glitch ở cầu";
  if (id === "glitchFactory") return "ổn định glitch ở xưởng";
  const all = story.flatMap((scene) => scene.entities);
  const found = all.find((entity) => entity.id === id);
  return found ? found.label : itemLabel(id);
}

function badEnding() {
  state.ending = true;
  audioManager.playSound("ending", 0.8);
  endingTitle.textContent = "Khi giấc mơ im lặng";
  endingText.textContent = "Ý chí cạn kiệt trước khi Project được mở lại. Thành phố vẫn sáng đèn, nhưng căn phòng im lặng. Đây không phải phán xét, chỉ là một nhánh tối của câu chuyện. Chơi lại, đi chậm hơn, nhặt lại từng phần của chính mình.";
  overlay.classList.remove("hidden");
}

function updatePrompt() {
  const target = frameNearestTarget || nearestInteractive();
  if (target) {
    dialogueText.textContent = `${deviceProfile.mobile ? "Nhấn E để tương tác" : "Nhấn E"}: ${target.label}.`;
    return;
  }
  if (state.pressure >= 70) {
    dialogueText.textContent = deviceProfile.mobile
      ? "Áp lực đang dâng cao. Giữ nút F để bình tâm và kéo lại ý chí."
      : "Áp lực đang dâng cao. Giữ F để bình tâm và kéo lại ý chí.";
    return;
  }
  dialogueText.textContent = currentScene().objective;
}

function seedSceneParticles(scene) {
  particles.length = 0;
  const qualityScale = deviceProfile.lowPower ? 0.62 : 1;
  const rainCount = Math.round((scene.id === "roomNow" || scene.id === "roomPast" ? 26 : scene.id === "rooftop" ? 140 : 96) * qualityScale);
  for (let i = 0; i < rainCount; i++) {
    particles.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: -80 - Math.random() * 70,
      vy: 210 + Math.random() * 180,
      life: 1,
      kind: "rain",
    });
  }
  for (let i = 0; i < Math.round(28 * qualityScale); i++) {
    particles.push({
      x: Math.random() * W,
      y: 100 + Math.random() * 260,
      vx: -12 + Math.random() * 24,
      vy: -6 + Math.random() * 12,
      life: Math.random(),
      kind: "dust",
    });
  }
}

function updateParticles(dt, scene) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= p.kind === "spark" ? dt * 2.5 : dt * 0.08;
    if (p.kind === "spark") {
      if (p.life <= 0) {
        p.active = false;
        particles.splice(i, 1);
      }
      continue;
    }
    if (p.x < -30 || p.y > H + 30 || p.life <= 0) {
      p.x = Math.random() * W;
      p.y = -20 - Math.random() * H * 0.2;
      p.life = 0.6 + Math.random() * 0.7;
      if (p.kind === "dust") {
        p.y = 100 + Math.random() * 260;
        p.vx = -12 + Math.random() * 24;
        p.vy = -6 + Math.random() * 12;
      }
    }
  }
  if (scene.id === "roomPast" || scene.id === "roomNow") {
    for (const p of particles) {
      if (p.kind === "rain") p.life = 0;
    }
  }
}

function addFloatText(x, y, text) {
  addFloatTextPooled(x, y, text);
}

function updateFloatTexts(dt) {
  // floatTexts chỉ chứa danh sách đang active (vì vậy chỉ cần update & prune)
  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const t = floatTexts[i];
    t.y -= 24 * dt;
    t.life -= 1.3 * dt;
    if (t.life <= 0) {
      t.active = false;
      floatTexts.splice(i, 1);
    }
  }
}


function draw() {
  const scene = currentScene();
  ctx.save();
  if (screenShake > 0) {
    ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
  }
  drawBackground(scene);
  drawExits(scene);
  drawEntities(scene);
  drawPlayerAura();
  drawInteractionHint();
  drawPlayer();
  drawParticles();
  drawCanvasHud(scene);
  drawFloatTexts();
  drawVignette();
  drawPostFX();
  drawEchoVisionOverlay();
  drawStitchOverlay();
  drawTransition();
  drawCinematicOverlay();
  drawPauseOverlay();
  ctx.restore();
}

function drawEchoVisionOverlay() {
  if (!input.has(ECHO_VISION_KEY)) return;
  ctx.fillStyle = "rgba(79, 227, 255, 0.08)";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(79, 227, 255, 0.16)";
  for (let x = 0; x < W; x += 42) ctx.strokeRect(x, 0, 1, H);
}

function drawStitchOverlay() {
  if (!stitchGame) return;
  ctx.fillStyle = "rgba(3, 5, 10, 0.74)";
  ctx.fillRect(0, 0, W, H);
  drawPixelText(282, 96, "MEMORY STITCH", "#8ff2ff", 22);
  drawPixelText(228, 126, "Kéo và nối đúng thứ tự các thread ký ức", "#dbe5f0", 13);
  for (const node of stitchGame.nodes) {
    const done = stitchGame.sequence.indexOf(node.id) < stitchGame.progress;
    ctx.fillStyle = done ? "#4fe3ff" : "#253044";
    ctx.fillRect(node.x - 12, node.y - 12, 24, 24);
    ctx.strokeStyle = done ? "#8ff2ff" : "#4f5f76";
    ctx.strokeRect(node.x - 12, node.y - 12, 24, 24);
  }
  if (stitchGame.trail.length > 1) {
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(stitchGame.trail[0].x, stitchGame.trail[0].y);
    for (let i = 1; i < stitchGame.trail.length; i++) ctx.lineTo(stitchGame.trail[i].x, stitchGame.trail[i].y);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}

function drawPostFX() {
  if (deviceProfile.lowPower || deviceProfile.reducedMotion) return;
  // Fake bloom strip: soft additive wash based on current pressure.
  const bloomAlpha = 0.03 + Math.max(0, 40 - state.pressure) * 0.0005;
  ctx.fillStyle = `rgba(79, 227, 255, ${bloomAlpha.toFixed(3)})`;
  ctx.fillRect(0, 0, W, H);
  // Scanline effect for CRT-like mood.
  ctx.fillStyle = "rgba(3, 5, 10, 0.08)";
  for (let y = 0; y < H; y += 4) {
    ctx.fillRect(0, y, W, 1);
  }
}

function drawCinematicOverlay() {
  if (cinematicTimer <= 0) return;
  const chapter = CHAPTER_CINEMATICS[cinematicScene];
  if (!chapter) return;
  const alpha = Math.min(1, cinematicTimer * 0.8);
  ctx.fillStyle = `rgba(3, 5, 10, ${(alpha * 0.42).toFixed(2)})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = alpha;
  drawPixelText(252, 222, chapter.title, "#ffd166", 22);
  drawPixelText(226, 256, chapter.subtitle, "#dbe5f0", 14);
  ctx.globalAlpha = 1;
}

function drawPlayerAura() {
  const px = player.x + player.w / 2;
  const py = player.y + player.h / 2;
  const radius = 96 + (100 - state.pressure) * 0.5;
  const aura = ctx.createRadialGradient(px, py, 14, px, py, radius);
  aura.addColorStop(0, "rgba(79, 227, 255, 0.16)");
  aura.addColorStop(1, "rgba(79, 227, 255, 0)");
  ctx.fillStyle = aura;
  ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
}

function drawPauseOverlay() {
  if (!state.paused) return;
  ctx.fillStyle = "rgba(3, 5, 10, 0.62)";
  ctx.fillRect(0, 0, W, H);
  drawPixelText(408, 250, "TẠM DỪNG", "#ffd166", 24);
  drawPixelText(332, 278, "Nhấn P hoặc Esc để tiếp tục", "#dbe5f0", 14);
}

let frameNearestTarget = null;

function updateNearestTargetCache() {
  // Chỉ tính 1 lần/frame để giảm CPU
  frameNearestTarget = nearestInteractive();
}

function drawInteractionHint() {
  const target = frameNearestTarget;
  if (!target) return;
  const pulse = 0.45 + Math.sin(frame / 10) * 0.18 + interactionPulse * 0.35;
  ctx.strokeStyle = `rgba(79, 227, 255, ${pulse})`;
  ctx.lineWidth = 2;
  ctx.strokeRect(target.x - 28, target.y - 30, 56, 58);
  ctx.lineWidth = 1;
  drawPixelText(target.x - 18, target.y - 36, deviceProfile.mobile ? "TAP" : "E", "#4fe3ff", 14);
}


function drawBackground(scene) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, scene.palette[0]);
  g.addColorStop(0.62, scene.palette[1]);
  g.addColorStop(1, scene.palette[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  drawParallaxDepth(scene);
  if (scene.id === "roomPast") drawRoomPast();
  if (scene.id === "city") drawCity();
  if (scene.id === "station") drawStation();
  if (scene.id === "bridge") drawBridge();
  if (scene.id === "factory") drawFactory();
  if (scene.id === "rooftop") drawRooftop();
  if (scene.id === "silentApartments") drawSilentApartments();
  if (scene.id === "voidSea") drawVoidSea();
  if (scene.id === "roomNow") drawRoomNow();
  drawEmotionalShift(scene);
}

function drawParallaxDepth(scene) {
  const drift = frame * 0.16 + player.x * 0.08;
  const nearColor = scene.id === "factory" ? "rgba(255,95,143,0.12)" : "rgba(79,227,255,0.12)";
  const midColor = scene.id === "station" ? "rgba(143,242,255,0.08)" : "rgba(255,209,102,0.07)";
  const farColor = "rgba(20,28,44,0.55)";

  for (let i = 0; i < 14; i++) {
    const x = ((i * 84 - drift * 0.35) % (W + 120)) - 60;
    const h = 90 + (i % 4) * 28;
    ctx.fillStyle = farColor;
    ctx.fillRect(x, scene.floor - h - 90, 62, h);
  }
  for (let i = 0; i < 10; i++) {
    const x = ((i * 120 - drift * 0.75) % (W + 200)) - 100;
    const h = 120 + (i % 3) * 36;
    ctx.fillStyle = midColor;
    ctx.fillRect(x, scene.floor - h - 36, 86, h);
  }
  for (let i = 0; i < 8; i++) {
    const x = ((i * 150 - drift * 1.1) % (W + 240)) - 120;
    const h = 72 + (i % 2) * 40;
    ctx.fillStyle = nearColor;
    ctx.fillRect(x, scene.floor - h, 92, h);
  }
}

function drawEmotionalShift(scene) {
  if (state.emotionalMode === "despair") {
    ctx.fillStyle = "rgba(20, 30, 70, 0.24)";
    ctx.fillRect(0, 0, W, H);
    if (scene.id === "bridge" || scene.id === "factory") {
      ctx.fillStyle = "rgba(18, 34, 60, 0.2)";
      ctx.fillRect(0, H * 0.62, W, H * 0.38);
    }
  } else if (state.emotionalMode === "acceptance") {
    ctx.fillStyle = "rgba(79, 227, 255, 0.08)";
    ctx.fillRect(0, 0, W, H);
  } else if (state.emotionalMode === "seeking") {
    ctx.fillStyle = "rgba(255, 209, 102, 0.06)";
    ctx.fillRect(0, 0, W, H);
  }
}

function drawCityBlocks(baseY, parallax, colorA, colorB) {
  for (let i = 0; i < 15; i++) {
    const x = ((i * 74 + frame * parallax) % 1100) - 80;
    const h = 120 + ((i * 43) % 160);
    ctx.fillStyle = i % 2 ? colorA : colorB;
    ctx.fillRect(x, baseY - h, 56, h);
    for (let y = baseY - h + 18; y < baseY - 8; y += 22) {
      ctx.fillStyle = (i + y + Math.floor(frame / 24)) % 4 === 0 ? "#ffd166" : "#263451";
      ctx.fillRect(x + 9, y, 8, 9);
      ctx.fillStyle = (i + y) % 5 === 0 ? "#4fe3ff" : "#263451";
      ctx.fillRect(x + 32, y + 3, 10, 8);
    }
  }
}

function drawRoomPast() {
  drawCityBlocks(280, -0.08, "#11182a", "#161d32");
  ctx.fillStyle = "#080a0f";
  ctx.fillRect(0, 424, W, 116);
  ctx.fillStyle = "#192234";
  ctx.fillRect(0, 424, W, 8);
  ctx.fillStyle = "#111827";
  ctx.fillRect(74, 290, 180, 134);
  ctx.fillStyle = "#24304a";
  ctx.fillRect(96, 310, 86, 46);
  drawPixelText(90, 188, "NƠI GIẤC MƠ QUAY LẠI", "#4fe3ff", 18);
  drawPixelText(312, 242, "build another world", "#ffd166", 16);
}

function drawCity() {
  drawCityBlocks(248, -0.18, "#10192b", "#18213a");
  ctx.fillStyle = "#0a0d13";
  ctx.fillRect(0, 424, W, 116);
  ctx.fillStyle = "#1a2333";
  ctx.fillRect(0, 424, W, 8);
  drawNeonSign(60, 152, "ELYSIUM", "#4fe3ff");
  drawNeonSign(626, 116, "NO SIGNAL", "#ff5f8f");
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? "#ff5f8f" : "#4fe3ff";
    ctx.fillRect((i * 118 + frame * 2.1) % W, 462 + (i % 3) * 16, 46, 4);
  }
}

function drawStation() {
  drawCityBlocks(268, -0.11, "#11192a", "#171f33");
  ctx.fillStyle = "#0b0f18";
  ctx.fillRect(0, 418, W, 122);
  ctx.fillStyle = "#263145";
  for (let x = 0; x < W; x += 78) {
    ctx.fillRect(x, 324, 8, 92);
    ctx.fillRect(x, 408, 56, 6);
  }
  drawPixelText(104, 182, "GA ĐÊM - TUYẾN CÔ ĐƠN", "#4fe3ff", 15);
}

function drawBridge() {
  drawCityBlocks(286, -0.08, "#0f1728", "#151d30");
  ctx.fillStyle = "#06080e";
  ctx.fillRect(0, 408, W, 132);
  ctx.fillStyle = "#0b1420";
  ctx.fillRect(0, 432, W, 108);
  for (let x = 0; x < W; x += 58) {
    ctx.fillStyle = x % 116 === 0 ? "#1a2a3d" : "#0f1b2b";
    ctx.fillRect(x, 396, 44, 14);
    ctx.fillRect(x + 18, 350, 8, 58);
  }
  ctx.strokeStyle = "#4fe3ff";
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.lineTo(W, 360);
  ctx.stroke();
}

function drawFactory() {
  drawCityBlocks(274, -0.05, "#10151f", "#171f2f");
  ctx.fillStyle = "#0a0d13";
  ctx.fillRect(0, 416, W, 124);
  for (let i = 0; i < 9; i++) {
    const x = 40 + i * 100;
    ctx.fillStyle = "#1f2738";
    ctx.fillRect(x, 304, 46, 112);
    ctx.fillStyle = frame % 48 < 20 ? "#ff5f8f" : "#33455b";
    ctx.fillRect(x + 12, 326, 22, 10);
  }
  drawPixelText(582, 176, "CA ĐÊM KHÔNG HẾT", "#ff5f8f", 15);
}

function drawSilentApartments() {
  drawCityBlocks(280, -0.04, "#111827", "#1b2335");
  ctx.fillStyle = "#0b0f16";
  ctx.fillRect(0, 418, W, 122);
  for (let i = 0; i < 7; i++) {
    const x = 60 + i * 130;
    ctx.fillStyle = "#1b2435";
    ctx.fillRect(x, 300, 74, 118);
    ctx.fillStyle = (frame + i * 9) % 70 < 20 ? "#4fe3ff" : "#2a3348";
    ctx.fillRect(x + 18, 332, 38, 18);
  }
  drawPixelText(286, 160, "SILENT APARTMENTS", "#8ff2ff", 15);
}

function drawVoidSea() {
  ctx.fillStyle = "#03060d";
  ctx.fillRect(0, 0, W, H);
  const horizon = 330;
  for (let i = 0; i < 20; i++) {
    const y = horizon + i * 8;
    ctx.fillStyle = `rgba(79, 227, 255, ${0.02 + i * 0.005})`;
    ctx.fillRect(0, y + Math.sin(frame / 30 + i) * 2, W, 2);
  }
  drawPixelText(372, 174, "VOID SEA", "#8ff2ff", 16);
}

function drawRooftop() {
  drawCityBlocks(292, -0.06, "#111827", "#182032");
  ctx.fillStyle = "#090b10";
  ctx.fillRect(0, 414, W, 126);
  ctx.fillStyle = "#222b3d";
  ctx.fillRect(0, 404, W, 12);
  for (let x = 38; x < W; x += 92) {
    ctx.fillStyle = "#151a25";
    ctx.fillRect(x, 356, 18, 50);
  }
  ctx.fillStyle = "#121823";
  ctx.fillRect(80, 344, 184, 60);
  ctx.fillStyle = "#263044";
  ctx.fillRect(92, 326, 28, 18);
  drawPixelText(594, 184, "RAIN LOG", "#4fe3ff", 16);
}

function drawRoomNow() {
  ctx.fillStyle = "#11131a";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#171a23";
  ctx.fillRect(0, 0, W, 420);
  ctx.fillStyle = "#080a0f";
  ctx.fillRect(0, 420, W, 120);
  ctx.fillStyle = "#232838";
  ctx.fillRect(110, 104, 190, 154);
  ctx.fillStyle = "#07090f";
  ctx.fillRect(124, 118, 162, 126);
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = i % 2 ? "#4fe3ff" : "#ff5f8f";
    ctx.fillRect(128 + i * 8, 136 + (i % 5) * 18, 4, 12);
  }
  ctx.fillStyle = "#171f2c";
  ctx.fillRect(728, 304, 130, 88);
  ctx.fillStyle = "#061018";
  ctx.fillRect(748, 306, 92, 58);
  ctx.fillStyle = frame % 40 < 24 ? "#4fe3ff" : "#244052";
  ctx.fillRect(764, 324, 54, 8);
  ctx.fillRect(764, 340, 34, 6);
  ctx.fillStyle = "#2b3344";
  ctx.fillRect(746, 392, 96, 12);
  drawPixelText(724, 286, "PROJECT", "#ffd166", 16);
}

function drawExits(scene) {
  for (const exit of scene.exits) {
    const locked = (exit.requires || []).some((id) => !has(id));
    ctx.fillStyle = locked ? "rgba(255, 95, 143, 0.1)" : "rgba(79, 227, 255, 0.14)";
    ctx.fillRect(exit.x, exit.y, exit.w, exit.h);
    ctx.strokeStyle = locked ? "rgba(255, 95, 143, 0.45)" : "rgba(79, 227, 255, 0.6)";
    ctx.strokeRect(exit.x, exit.y, exit.w, exit.h);
  }
}

function drawEntities(scene) {
  for (const entity of scene.entities) {
    if (state.emotionalMode === "despair" && (entity.kind === "npc" || entity.kind === "echo")) continue;
    if (entity.kind === "memory" && state.memories.includes(entity.id)) continue;
    if (entity.kind === "item" && state.items.includes(entity.id)) continue;
    if (entity.kind === "hiddenFragment" && !input.has(ECHO_VISION_KEY)) continue;
    if (entity.kind === "hazard") drawHazard(entity);
    if (entity.kind === "memory") drawMemory(entity);
    if (entity.kind === "item") drawItem(entity);
    if (entity.kind === "puzzle") drawPuzzleNode(entity);
    if (entity.kind === "stitchTerminal") drawStitchTerminal(entity);
    if (entity.kind === "soundNode") drawSoundNode(entity);
    if (entity.kind === "selfEcho") drawSelfEcho(entity);
    if (entity.kind === "glitchGate") drawGlitchGate(entity);
    if (entity.kind === "hiddenFragment") drawHiddenFragment(entity);
    if (entity.kind === "echo") drawEcho(entity);
    if (entity.kind === "npc") drawNpc(entity);
    if (entity.kind === "boss") drawBoss(entity);
  }
  if (scene.terminal) drawTerminalGlow(scene.terminal);
}

function drawHazard(entity) {
  const pulse = 0.16 + Math.sin(frame / 12) * 0.06;
  ctx.fillStyle = `rgba(255, 95, 143, ${pulse})`;
  ctx.fillRect(entity.x, entity.y, entity.w, entity.h);
  ctx.strokeStyle = "rgba(255, 95, 143, 0.55)";
  ctx.strokeRect(entity.x, entity.y, entity.w, entity.h);
  drawPixelText(entity.x + 5, entity.y - 8, entity.label, "#ff5f8f", 13);
}

function drawMemory(entity) {
  const bob = Math.sin((frame + entity.x) / 22) * 4;
  ctx.fillStyle = "rgba(255, 209, 102, 0.22)";
  ctx.fillRect(entity.x - 20, entity.y - 20 + bob, 40, 40);
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(entity.x - 8, entity.y - 8 + bob, 16, 16);
  ctx.fillStyle = "#fff1b7";
  ctx.fillRect(entity.x - 3, entity.y - 15 + bob, 6, 30);
}

function drawItem(entity) {
  const bob = Math.sin((frame + entity.x) / 20) * 3;
  ctx.fillStyle = "rgba(79, 227, 255, 0.18)";
  ctx.fillRect(entity.x - 20, entity.y - 22 + bob, 42, 36);
  if (entity.id === "laptop") drawLaptop(entity.x, entity.y + bob);
  if (entity.id === "notes") drawBook(entity.x, entity.y + bob);
  if (entity.id === "coffee") drawCoffee(entity.x, entity.y + bob);
  if (entity.id === "projectKey") drawKeyText(entity.x, entity.y + bob);
}

function drawNpc(entity) {
  const x = entity.x;
  const y = entity.y;
  ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
  ctx.fillRect(x - 8, y + 34, 32, 6);
  ctx.fillStyle = "#1f2634";
  ctx.fillRect(x, y + 8, 16, 28);
  ctx.fillStyle = "#8b98aa";
  ctx.fillRect(x + 3, y, 10, 10);
  ctx.fillStyle = "#ff5f8f";
  ctx.fillRect(x + 4, y + 4, 8, 2);
}

function drawEcho(entity) {
  const x = entity.x;
  const y = entity.y;
  const glow = 0.3 + Math.sin(frame / 12 + x * 0.02) * 0.08;
  ctx.fillStyle = `rgba(79, 227, 255, ${glow})`;
  ctx.fillRect(x - 12, y - 4, 36, 42);
  ctx.fillStyle = "#132435";
  ctx.fillRect(x - 2, y + 4, 16, 24);
  ctx.fillStyle = "#9fefff";
  ctx.fillRect(x + 1, y - 4, 10, 10);
  drawPixelText(x - 30, y - 12, "ECHO", "#4fe3ff", 10);
}

function drawBoss(entity) {
  const rt = bossRuntime(entity);
  const x = Math.round(rt.x);
  const y = Math.round(rt.y);
  const pulse = 0.38 + Math.sin(frame / 6) * 0.12;
  ctx.fillStyle = `rgba(255, 95, 143, ${pulse})`;
  ctx.fillRect(x - 18, y - 22, 40, 46);
  ctx.strokeStyle = "rgba(255, 95, 143, 0.85)";
  ctx.strokeRect(x - 18, y - 22, 40, 46);
  ctx.fillStyle = "#1b0a12";
  ctx.fillRect(x - 8, y - 10, 20, 22);
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(x - 4, y - 2, 4, 4);
  ctx.fillRect(x + 4, y - 2, 4, 4);
  drawPixelText(x - 42, y - 28, entity.label, "#ff5f8f", 11);
}

function drawPuzzleNode(entity) {
  const solved = !!state.flags[entity.puzzle];
  const cfg = PUZZLES[entity.puzzle];
  const layer = (state.puzzleLayerProgress[entity.puzzle] || 0) + 1;
  const c = solved ? "#4fe3ff" : "#ffd166";
  ctx.fillStyle = solved ? "rgba(79, 227, 255, 0.22)" : "rgba(255, 209, 102, 0.2)";
  ctx.fillRect(entity.x - 16, entity.y - 16, 32, 32);
  ctx.strokeStyle = c;
  ctx.strokeRect(entity.x - 16, entity.y - 16, 32, 32);
  drawPixelText(entity.x - 14, entity.y + 6, (entity.step || "?").slice(0, 3).toUpperCase(), c, 11);
  if (!solved && cfg && cfg.layers.length > 1) {
    drawPixelText(entity.x - 8, entity.y - 20, `${Math.min(layer, cfg.layers.length)}`, "#dbe5f0", 10);
  }
}

function drawGlitchGate(entity) {
  const active = state.flags[entity.id];
  const okMode = state.emotionalMode === entity.mode;
  const alpha = active ? 0.16 : okMode ? 0.3 : 0.18;
  ctx.fillStyle = `rgba(255,95,143,${alpha})`;
  ctx.fillRect(entity.x - 20, entity.y - 20, 40, 40);
  ctx.strokeStyle = active ? "#4fe3ff" : okMode ? "#ffd166" : "#ff5f8f";
  ctx.strokeRect(entity.x - 20, entity.y - 20, 40, 40);
  drawPixelText(entity.x - 18, entity.y - 26, entity.mode.slice(0, 3).toUpperCase(), ctx.strokeStyle, 10);
}

function drawStitchTerminal(entity) {
  const solved = !!state.flags[entity.gate];
  ctx.fillStyle = solved ? "rgba(79,227,255,0.25)" : "rgba(255,209,102,0.2)";
  ctx.fillRect(entity.x - 18, entity.y - 18, 36, 36);
  ctx.strokeStyle = solved ? "#4fe3ff" : "#ffd166";
  ctx.strokeRect(entity.x - 18, entity.y - 18, 36, 36);
  drawPixelText(entity.x - 16, entity.y - 24, "STITCH", ctx.strokeStyle, 10);
}

function drawSoundNode(entity) {
  const solved = !!state.flags[entity.gate];
  ctx.fillStyle = solved ? "rgba(79,227,255,0.2)" : "rgba(219,229,240,0.12)";
  ctx.fillRect(entity.x - 14, entity.y - 14, 28, 28);
  ctx.strokeStyle = solved ? "#4fe3ff" : "#dbe5f0";
  ctx.strokeRect(entity.x - 14, entity.y - 14, 28, 28);
  drawPixelText(entity.x - 12, entity.y - 18, entity.tone.slice(0, 2).toUpperCase(), ctx.strokeStyle, 10);
}

function drawSelfEcho(entity) {
  const accepted = state.selfEchoAccepted.includes(entity.id);
  ctx.fillStyle = accepted ? "rgba(79,227,255,0.22)" : "rgba(255,95,143,0.16)";
  ctx.fillRect(entity.x - 14, entity.y - 18, 28, 38);
  ctx.strokeStyle = accepted ? "#4fe3ff" : "#ff5f8f";
  ctx.strokeRect(entity.x - 14, entity.y - 18, 28, 38);
  drawPixelText(entity.x - 18, entity.y - 24, "SELF", ctx.strokeStyle, 9);
}

function drawHiddenFragment(entity) {
  ctx.fillStyle = "rgba(143, 242, 255, 0.22)";
  ctx.fillRect(entity.x - 10, entity.y - 10, 20, 20);
  ctx.strokeStyle = "#8ff2ff";
  ctx.strokeRect(entity.x - 10, entity.y - 10, 20, 20);
}

function drawLaptop(x, y) {
  ctx.fillStyle = "#283348";
  ctx.fillRect(x - 13, y - 10, 26, 16);
  ctx.fillStyle = "#4fe3ff";
  ctx.fillRect(x - 9, y - 7, 18, 8);
  ctx.fillStyle = "#1a2130";
  ctx.fillRect(x - 17, y + 7, 34, 5);
}

function drawBook(x, y) {
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(x - 12, y - 12, 24, 24);
  ctx.fillStyle = "#4f3b22";
  ctx.fillRect(x - 2, y - 12, 4, 24);
}

function drawCoffee(x, y) {
  ctx.fillStyle = "#ff5f8f";
  ctx.fillRect(x - 7, y - 13, 14, 26);
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(x - 6, y - 7, 12, 7);
}

function drawKeyText(x, y) {
  ctx.fillStyle = "#4fe3ff";
  ctx.fillRect(x - 18, y - 8, 36, 16);
  ctx.fillStyle = "#061018";
  ctx.fillRect(x - 12, y - 3, 24, 3);
}

function drawTerminalGlow(term) {
  ctx.fillStyle = "rgba(79, 227, 255, 0.08)";
  ctx.fillRect(term.x - 12, term.y - 12, term.w + 24, term.h + 24);
}

function drawPlayer() {
  const walk = Math.abs(Math.sin(player.walk));
  const x = Math.round(player.x);
  const y = Math.round(player.y);
  ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
  ctx.fillRect(x - 7, y + player.h - 2, 38, 7);
  ctx.fillStyle = "#18202c";
  ctx.fillRect(x + 5, y + 12, 14, 22);
  ctx.fillStyle = "#d7c0a6";
  ctx.fillRect(x + 6, y + 2, 12, 12);
  ctx.fillStyle = "#111318";
  ctx.fillRect(x + 4, y, 16, 6);
  ctx.fillStyle = "#4fe3ff";
  ctx.fillRect(x + (player.facing > 0 ? 15 : 3), y + 8, 3, 3);
  ctx.fillStyle = "#10141c";
  ctx.fillRect(x + 4, y + 34, 5, 5 + walk * 3);
  ctx.fillRect(x + 16, y + 34, 5, 5 + (1 - walk) * 3);
  ctx.fillStyle = "#ff5f8f";
  ctx.fillRect(x + 3, y + 18, 3, 12);
  ctx.fillRect(x + 19, y + 18, 3, 12);
}

function drawParticles() {
  for (const p of particles) {
    if (p.kind === "rain") {
      ctx.strokeStyle = `rgba(150, 210, 255, ${0.12 + p.life * 0.22})`;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 8, p.y + 18);
      ctx.stroke();
    } else if (p.kind === "spark") {
      ctx.fillStyle = p.color || "#ffd166";
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillRect(p.x, p.y, p.size || 2, p.size || 2);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = `rgba(255, 209, 102, ${0.08 + p.life * 0.18})`;
      ctx.fillRect(p.x, p.y, 2, 2);
    }
  }
}

function drawCanvasHud(scene) {
  ctx.fillStyle = "rgba(3, 5, 10, 0.72)";
  ctx.fillRect(20, 18, 314, 124);
  ctx.strokeStyle = "rgba(79, 227, 255, 0.28)";
  ctx.strokeRect(20, 18, 314, 124);
  drawPixelText(34, 40, "MỤC TIÊU", "#4fe3ff", 14);
  drawPixelText(34, 62, scene.objective.slice(0, 34), "#dbe5f0", 13);
  // Cache pha để giảm gọi storyPhase() mỗi frame
  if (frame % 10 === 0) cachedStoryPhase = storyPhase();
  drawPixelText(34, 82, `Pha: ${cachedStoryPhase}`, "#ffd166", 13);

  if (ELYSIUM_ZONES[scene.id]) drawPixelText(34, 100, ELYSIUM_ZONES[scene.id], "#8ff2ff", 11);
  if (input.has(ECHO_VISION_KEY)) drawPixelText(34, 116, "ECHO VISION: ON", "#4fe3ff", 11);
  let x = 350;
  for (const id of requiredItems) {
    ctx.fillStyle = state.items.includes(id) ? "#ffd166" : "#253044";
    ctx.fillRect(x, 28, 22, 22);
    x += 30;
  }
  ctx.fillStyle = "#253044";
  ctx.fillRect(350, 58, 138, 8);
  ctx.fillStyle = state.will > 45 ? "#4fe3ff" : "#ff5f8f";
  ctx.fillRect(350, 58, 138 * (state.will / 100), 8);
  ctx.fillStyle = "#253044";
  ctx.fillRect(350, 70, 138, 6);
  ctx.fillStyle = state.pressure < 45 ? "#4fe3ff" : "#ff5f8f";
  ctx.fillRect(350, 70, 138 * (state.pressure / 100), 6);
  drawPixelText(496, 76, "ÁP LỰC", "#dbe5f0", 11);
  drawSceneCompletionDots();
  drawEndingScoreHint();
}

function drawSceneCompletionDots() {
  let x = 510;
  for (const scene of story) {
    ctx.fillStyle = state.completedScenes.includes(scene.id) ? "#ffd166" : "#253044";
    ctx.fillRect(x, 28, 14, 14);
    x += 20;
  }
}

let cachedEndingScoreLabel = "";
let cachedEndingScoreColor = "#ff5f8f";
let cachedEndingScoreFrame = -1;

function getEndingScoreUI() {
  // Cache để tránh gọi endingScore() mỗi frame.
  // endingScore() duyệt flags/fragments và có thể khá tốn.
  if (cachedEndingScoreFrame === frame) return;
  if (frame - cachedEndingScoreFrame < 8) return;

  const score = endingScore();
  cachedEndingScoreLabel = score >= 110 ? "TÁI SINH" : score >= 92 ? "QUAY LẠI" : score >= 74 ? "ÁNH ĐÈN" : score >= 58 ? "MONG MANH" : "TAN VỠ";
  cachedEndingScoreColor = score >= 74 ? "#4fe3ff" : "#ff5f8f";
  cachedEndingScoreFrame = frame;
}

function drawEndingScoreHint() {
  getEndingScoreUI();
  drawPixelText(628, 40, `KẾT: ${cachedEndingScoreLabel}`, cachedEndingScoreColor, 13);
}


function drawFloatTexts() {
  for (const t of floatTexts) {
    ctx.globalAlpha = Math.max(0, t.life);
    drawPixelText(t.x, t.y, t.text, "#ffd166", 14);
    ctx.globalAlpha = 1;
  }
}

function drawNeonSign(x, y, text, color) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
  ctx.fillRect(x - 10, y - 18, text.length * 11 + 20, 32);
  drawPixelText(x, y, text, color, 16);
}

function drawPixelText(x, y, text, color, size = 16) {
  ctx.font = `${size}px monospace`;
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
}

function drawVignette() {
  const stressDarkness = 0.52 + state.pressure * 0.0022;
  const g = ctx.createRadialGradient(W / 2, H / 2, 170, W / 2, H / 2, 570);
  g.addColorStop(0, "rgba(0, 0, 0, 0)");
  g.addColorStop(1, `rgba(0, 0, 0, ${Math.min(0.82, stressDarkness).toFixed(2)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawTransition() {
  if (transition <= 0) return;
  ctx.fillStyle = `rgba(3, 5, 10, ${transition})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = transition;
  drawPixelText(330, 260, currentScene().name, "#4fe3ff", 22);
  ctx.globalAlpha = 1;
}

function loop(time = 0) {
  const dt = Math.min(0.033, (time - (window.lastTime || 0)) / 1000 || 0.016);
  window.lastTime = time;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function bindKeyboard() {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    
    // Skip typewriter dialogue on any key press
    if (dialogueManager.isTyping) {
      dialogueManager.skip();
      event.preventDefault();
      return;
    }
    
    if (key === "p" || key === "escape") {
      togglePause();
      event.preventDefault();
      return;
    }
    if (state.paused) return;
    input.add(key);
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (key === "e" || key === " ") interact();
    if (key === "r") resetGame();
    if (key === "m") toggleAudio();
  });
  window.addEventListener("keyup", (event) => input.delete(event.key.toLowerCase()));
}

function togglePause() {
  if (state.ending) return;
  state.paused = !state.paused;
  if (state.paused) {
    input.clear();
    controlState.touchX = 0;
    controlState.touchY = 0;
    controlState.gamepadX = 0;
    controlState.gamepadY = 0;
    setMessage("Đã tạm dừng game.", 90);
  } else {
    setMessage(currentScene().objective, 120);
  }
}

function applyDeviceProfile() {
  document.body.dataset.device = deviceProfile.mobile ? "mobile" : "desktop";
  if (deviceProfile.lowPower) {
    canvas.style.imageRendering = "auto";
    ctx.shadowBlur = 0;
  }
}

function bindTouchControls() {
  bindStitchInput();
  for (const button of document.querySelectorAll("[data-key]")) {
    const key = button.dataset.key;
    const press = (event) => {
      event.preventDefault();
      input.add(key);
    };
    const release = (event) => {
      event.preventDefault();
      input.delete(key);
    };
    button.addEventListener("pointerdown", press);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("pointerleave", release);
  }
  document.querySelector("[data-action='interact']").addEventListener("pointerdown", (event) => {
    event.preventDefault();
    interact();
  });
  const calmBtn = document.querySelector("[data-action='calm']");
  if (calmBtn) {
    calmBtn.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      input.add("f");
    });
    const stopCalm = (event) => {
      event.preventDefault();
      input.delete("f");
    };
    calmBtn.addEventListener("pointerup", stopCalm);
    calmBtn.addEventListener("pointercancel", stopCalm);
    calmBtn.addEventListener("pointerleave", stopCalm);
  }
}

function bindStitchInput() {
  const onDown = (event) => {
    if (!stitchGame) return;
    event.preventDefault();
    handleStitchPointer("down", event.offsetX, event.offsetY);
  };
  const onMove = (event) => {
    if (!stitchGame) return;
    event.preventDefault();
    handleStitchPointer("move", event.offsetX, event.offsetY);
  };
  const onUp = (event) => {
    if (!stitchGame) return;
    event.preventDefault();
    handleStitchPointer("up", event.offsetX, event.offsetY);
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
}

restartBtn.addEventListener("click", () => {
  localStorage.removeItem(SAVE_KEY);
  resetGame();
});

if (stayBtn) {
  stayBtn.addEventListener("click", () => resolveFinalChoice("stay"));
}

if (returnBtn) {
  returnBtn.addEventListener("click", () => resolveFinalChoice("return"));
}

// Audio control functions
function toggleAudio() {
  const btn = document.getElementById("toggleSound");
  if (!btn) return;
  
  const isMuted = audioManager.masterVolume === 0;
  audioManager.setMasterVolume(isMuted ? 0.7 : 0);
  
  btn.classList.toggle("muted", audioManager.masterVolume === 0);
  btn.textContent = audioManager.masterVolume === 0 ? "🔇" : "🔊";
}

const toggleBtn = document.getElementById("toggleSound");
if (toggleBtn) {
  toggleBtn.addEventListener("click", toggleAudio);
  // Update button state on load
  const isMuted = audioManager.masterVolume === 0;
  toggleBtn.classList.toggle("muted", isMuted);
  toggleBtn.textContent = isMuted ? "🔇" : "🔊";
}

const difficultyBtn = document.getElementById("difficultyBtn");
if (difficultyBtn) {
  difficultyBtn.addEventListener("click", cycleDifficulty);
}

// Handle audio autoplay restrictions
document.addEventListener("click", () => {
  // Skip typewriter dialogue on click
  if (dialogueManager.isTyping) {
    dialogueManager.skip();
    return;
  }
  if (audioManager.currentBgm && audioManager.currentBgm.paused) {
    audioManager.currentBgm.play().catch(() => {});
  }
}, { once: false });

bindKeyboard();
bindTouchControls();
applyDeviceProfile();
loadSettings();
updateDifficultyButton();
loadGame();
loop();
