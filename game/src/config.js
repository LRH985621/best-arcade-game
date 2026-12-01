// Emberfall Harbor — config.js
// All tuning constants: speeds, health, scores, wave curve.
// English comments only in code; the game world is original: the last
// lighthouse skiff defending Emberfall Harbor from falling ash-creatures.

'use strict';

// Canvas size (fixed logical resolution; the page scales it with CSS).
var VIEW_W = 1280;
var VIEW_H = 720;

// Shared mutable game state. Every module reads and writes this object.
var G = {
  mode: 'menu', // menu | playing | shop | gameover | paused
  prevMode: 'menu',
  time: 0, // seconds since boot
  playTime: 0, // seconds spent in active play
  score: 0,
  embers: 0, // currency: embers are both score fuel and shop money
  lives: 3,
  maxLives: 3,
  wave: 0,
  waveState: 'idle', // idle | spawning | fighting | boss | clear
  waveTimer: 0,
  spawnQueue: 0,
  spawnTimer: 0,
  combo: 0, // current graze combo
  comboTimer: 0, // seconds left before the combo decays
  mult: 1, // score multiplier from combo
  bestCombo: 0,
  kills: 0,
  grazes: 0,
  shotsFired: 0,
  shotsHit: 0,
  bossesKilled: 0,
  elitesKilled: 0,
  embersEarned: 0,
  deathCause: '',
  player: null,
  enemies: [],
  bullets: [], // player bullets
  ebullets: [], // enemy bullets
  pickups: [],
  particles: [],
  texts: [], // floating score texts
  boss: null,
  bossKind: null,
  bossMaxHp: 1,
  shake: 0, // screen shake magnitude
  shakeT: 0,
  hitStop: 0, // freeze frames after a kill (seconds)
  flash: 0, // red damage flash 0..1
  dashGhosts: [],
  shopOpen: false,
  shopHover: -1,
  medals: {}, // id -> true when earned this session
  medalsNew: [], // medals earned this run, shown on game over
  seed: 1337,
  frozen: false, // screenshot mode: render only, no updates
  shotMode: null,
  errors: [], // window.onerror collector for self-check
  muted: false,
  musicOn: true,
  bossWarnT: 0,
  waveClearT: 0,
  lowHp: false,
};

// ---------------------------------------------------------------- tuning

var CFG = {
  playerSpeed: 340,
  playerRadius: 16,
  playerFireRate: 0.16, // seconds between shots
  bulletSpeed: 720,
  bulletDamage: 1,
  bulletRadius: 5,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 1.6,
  dashInvuln: 0.28,
  grazeRadius: 46, // a bullet passing inside this ring (but outside the hit radius) grazes
  grazeScore: 25,
  comboWindow: 4.0, // seconds to keep the combo alive
  comboPerGraze: 1,
  multStep: 10, // every 10 combo adds +0.5x
  multMax: 8,
  pickupMagnet: 90,
  pickupValue: 10,
  waveGap: 3.0, // seconds between waves
  spawnInterval: 0.55, // base seconds between spawns inside a wave
  eliteChance: 0.12, // chance a spawned enemy is an elite variant
  eliteHpMult: 3,
  eliteScoreMult: 3,
  eliteSpeedMult: 1.15,
  bossEvery: 5, // every 5th wave is a boss wave
  scoreKillBase: 50,
  bossKillBonus: 5000,
  lowHpBonus: 500, // bonus per remaining life on wave clear
  hitStopKill: 0.045,
  hitStopBoss: 0.12,
  shakeHit: 7,
  shakeDeath: 16,
  shakeBoss: 10,
};

// ---------------------------------------------------------------- enemies
// 10 original ash-creature kinds. Each has its own movement and attack.
// kind: id, name, hp, speed, radius, score, color, behaviour tag.

var ENEMIES = [
  { kind: 'mote',   name: 'Ash Mote',    hp: 1,  speed: 55,  radius: 12, score: 50,  color: '#ffb347', move: 'drift',   shoot: null },
  { kind: 'bat',    name: 'Ember Bat',   hp: 2,  speed: 130, radius: 14, score: 80,  color: '#ff7a3c', move: 'sine',    shoot: null },
  { kind: 'wasp',   name: 'Cinder Wasp', hp: 2,  speed: 210, radius: 12, score: 120, color: '#ffd23c', move: 'zigzag',  shoot: 'single' },
  { kind: 'crab',   name: 'Soot Crab',   hp: 8,  speed: 40,  radius: 22, score: 200, color: '#c98a5a', move: 'slow',    shoot: 'triple' },
  { kind: 'jelly',  name: 'Spark Jelly', hp: 3,  speed: 70,  radius: 18, score: 150, color: '#7fe7ff', move: 'pulse',   shoot: 'burst' },
  { kind: 'wraith', name: 'Smoke Wraith',hp: 4,  speed: 95,  radius: 16, score: 250, color: '#b9a7ff', move: 'blink',   shoot: 'aimed' },
  { kind: 'golem',  name: 'Coal Golem',  hp: 16, speed: 32,  radius: 28, score: 400, color: '#8a8f98', move: 'slow',    shoot: 'aimed' },
  { kind: 'kite',   name: 'Gale Kite',   hp: 3,  speed: 260, radius: 13, score: 180, color: '#5aff8a', move: 'sweep',   shoot: null },
  { kind: 'eel',    name: 'Lantern Eel', hp: 6,  speed: 110, radius: 15, score: 300, color: '#ff5a8a', move: 'serpent', shoot: 'trail' },
  { kind: 'moth',   name: 'Pyre Moth',   hp: 5,  speed: 120, radius: 17, score: 320, color: '#ff9de2', move: 'orbit',   shoot: 'drop' },
];

// ---------------------------------------------------------------- bosses
// 3 bosses rotate on every 5th wave: wave 5, 10, 15, ...

var BOSSES = [
  {
    kind: 'lighthouse',
    name: 'THE DROWNED LIGHTHOUSE',
    hp: 420,
    radius: 64,
    color: '#ffb347',
    score: 5000,
    attack: 'rings', // rotating bullet rings
    intro: 'The drowned lighthouse rises from the black water...',
  },
  {
    kind: 'captain',
    name: 'CAPTAIN CINDER',
    hp: 520,
    radius: 52,
    color: '#ff5a3c',
    score: 6500,
    attack: 'charge', // charges at the skiff, summons wasps
    intro: 'Captain Cinder boards the harbor...',
  },
  {
    kind: 'leviathan',
    name: 'THE ASH LEVIATHAN',
    hp: 640,
    radius: 70,
    color: '#7fe7ff',
    score: 8000,
    attack: 'sweep', // sweeping ember breath + serpent segments
    intro: 'The Ash Leviathan breaches the harbor mouth...',
  },
];

// ---------------------------------------------------------------- shop
// 6 upgrades bought with embers between waves. Each has 3 levels.

var UPGRADES = [
  { id: 'twin',   name: 'Twin Cannons',    desc: '+1 projectile per shot',        costs: [60, 120, 200], max: 3 },
  { id: 'rapid',  name: 'Rapid Boiler',    desc: 'Fire rate +25% per level',      costs: [50, 110, 180], max: 3 },
  { id: 'hull',   name: 'Reinforced Hull', desc: '+1 lamp (life), max 5',         costs: [80, 160, 260], max: 3 },
  { id: 'magnet', name: 'Magnet Lantern',  desc: 'Ember pickup radius +60%',      costs: [40, 90, 150],  max: 3 },
  { id: 'dash',   name: 'Dash Dynamo',     desc: 'Dash cooldown -35%, dash hurts', costs: [70, 140, 220], max: 3 },
  { id: 'greed',  name: 'Ember Greed',     desc: 'Score and embers +25% / level',  costs: [60, 130, 210], max: 3 },
];

// ---------------------------------------------------------------- medals
// 6 medals (achievements), shown on the menu and on game over.

var MEDALS = [
  { id: 'firstblood', name: 'First Blood',   desc: 'Sink your first ash-creature', test: function () { return G.kills >= 1; } },
  { id: 'wave5',      name: 'Night Watch',   desc: 'Clear wave 5',                 test: function () { return G.wave >= 5; } },
  { id: 'wave10',     name: 'Harbor Hero',   desc: 'Clear wave 10',                test: function () { return G.wave >= 10; } },
  { id: 'bossslayer', name: 'Boss Slayer',   desc: 'Sink a boss',                  test: function () { return G.bossesKilled >= 1; } },
  { id: 'grazer',     name: 'Graze Master',  desc: 'Graze 50 bullets in one run',  test: function () { return G.grazes >= 50; } },
  { id: 'rich',       name: 'Ember Tycoon',  desc: 'Score 25,000 in one run',      test: function () { return G.score >= 25000; } },
];

// ---------------------------------------------------------------- helpers

// Deterministic PRNG (mulberry32) for screenshot staging and wave layout.
function rngFrom(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Clamp helper.
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// Distance helper.
function dist2(ax, ay, bx, by) {
  var dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
}
