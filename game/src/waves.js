// Emberfall Harbor — waves.js
// The wave director: builds each wave's spawn list, scales difficulty with
// the wave number, schedules a boss every 5th wave, and rolls elite variants.

'use strict';

// Wave composition: how many of each kind, scaled by wave number.
// Early waves are gentle; later waves mix fast shooters and elites.
function waveRoster(wave) {
  var roster = [];
  var add = function (kind, n) {
    for (var i = 0; i < n; i++) roster.push(kind);
  };
  add('mote', 4 + wave);
  add('bat', Math.floor(wave * 0.9));
  if (wave >= 2) add('wasp', Math.floor(wave * 0.6));
  if (wave >= 3) add('crab', Math.floor(wave * 0.35));
  if (wave >= 3) add('jelly', Math.floor(wave * 0.4));
  if (wave >= 4) add('wraith', Math.floor(wave * 0.3));
  if (wave >= 5) add('golem', Math.floor(wave * 0.25));
  if (wave >= 4) add('kite', Math.floor(wave * 0.45));
  if (wave >= 6) add('eel', Math.floor(wave * 0.3));
  if (wave >= 7) add('moth', Math.floor(wave * 0.35));
  // Shuffle so kinds arrive mixed.
  for (var i = roster.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = roster[i];
    roster[i] = roster[j];
    roster[j] = tmp;
  }
  return roster;
}

function isBossWave(wave) {
  return wave > 0 && wave % CFG.bossEvery === 0;
}

function startWave(n) {
  G.wave = n;
  G.waveState = 'spawning';
  G.waveTimer = 0;
  G.spawnTimer = 0.4;
  if (isBossWave(n)) {
    // Boss waves still send a trickle of small fry, then the boss.
    G.spawnQueue = waveRoster(n).slice(0, 6);
    G.bossSpawned = false;
    addFloatText(VIEW_W / 2, 300, 'WAVE ' + n + ' — BOSS INCOMING', '#ff5a3c', 22);
  } else {
    G.spawnQueue = waveRoster(n);
    G.bossSpawned = true; // no boss this wave
    addFloatText(VIEW_W / 2, 300, 'WAVE ' + n, '#ffd23c', 26);
  }
  checkMedals();
}

function updateWaves(dt) {
  if (G.mode !== 'playing') return;
  if (G.waveState === 'idle') {
    G.waveTimer -= dt;
    if (G.waveTimer <= 0) startWave(G.wave + 1);
    return;
  }
  if (G.waveState === 'spawning' || G.waveState === 'fighting') {
    // Spawn from the queue.
    if (G.spawnQueue.length > 0) {
      G.spawnTimer -= dt;
      if (G.spawnTimer <= 0) {
        var interval = Math.max(0.18, CFG.spawnInterval - G.wave * 0.02);
        G.spawnTimer = interval * (0.7 + Math.random() * 0.6);
        var kind = G.spawnQueue.shift();
        var elite = Math.random() < CFG.eliteChance + G.wave * 0.004;
        var x = 40 + Math.random() * (VIEW_W - 80);
        spawnEnemy(kind, x, -30, elite);
        if (G.spawnQueue.length === 0) G.waveState = 'fighting';
      }
    }
    // Boss arrives once the queue is empty.
    if (isBossWave(G.wave) && !G.bossSpawned && G.spawnQueue.length === 0 && G.enemies.length <= 2) {
      G.bossSpawned = true;
      var bossIdx = Math.floor(G.wave / CFG.bossEvery - 1);
      spawnBoss(bossIdx);
      G.waveState = 'boss';
    }
    // Wave cleared: no enemies, no boss, queue empty.
    if (G.spawnQueue.length === 0 && G.enemies.length === 0 && !G.boss && G.bossSpawned) {
      waveCleared();
    }
  } else if (G.waveState === 'boss') {
    if (!G.boss && G.enemies.length === 0) waveCleared();
  }
}

function waveCleared() {
  G.waveState = 'idle';
  G.waveTimer = CFG.waveGap;
  // Low-life bonus: surviving with lamps intact pays.
  var bonus = G.lives * CFG.lowHpBonus;
  G.score += bonus;
  addFloatText(VIEW_W / 2, 320, 'WAVE CLEAR!  +' + bonus + ' LOW-LAMP BONUS', '#7fe7ff', 20);
  AudioSys.waveClear();
  // Open the shop between waves.
  G.waveClearT = 0.6;
  setTimeout(function () {
    if (G.mode === 'playing' && G.waveState === 'idle') openShop();
  }, 600);
}

// Reset everything for a fresh run.
function resetRun() {
  G.score = 0;
  G.embers = 0;
  G.lives = 3;
  G.maxLives = 3;
  G.wave = 0;
  G.waveState = 'idle';
  G.waveTimer = 1.2;
  G.combo = 0;
  G.comboTimer = 0;
  G.mult = 1;
  G.bestCombo = 0;
  G.kills = 0;
  G.grazes = 0;
  G.shotsFired = 0;
  G.shotsHit = 0;
  G.bossesKilled = 0;
  G.elitesKilled = 0;
  G.embersEarned = 0;
  G.playTime = 0;
  G.deathCause = '';
  G.enemies = [];
  G.bullets = [];
  G.ebullets = [];
  G.pickups = [];
  G.particles = [];
  G.texts = [];
  G.boss = null;
  G.bossKind = null;
  G.medals = {};
  G.medalsNew = [];
  G.player = createPlayer();
  G.player.shots = 0;
  G.player.fireRateLv = 0;
  G.player.magnetLv = 0;
  G.player.dashLv = 0;
  G.player.greedLv = 0;
  ShopState.reset();
}

// Combo multiplier: every 10 combo adds +0.5x, capped at 8x.
function updateCombo(dt) {
  if (G.comboTimer > 0) {
    G.comboTimer -= dt;
    if (G.comboTimer <= 0) {
      G.combo = 0;
      G.mult = 1;
    }
  }
  G.mult = Math.min(CFG.multMax, 1 + Math.floor(G.combo / CFG.multStep) * 0.5);
}
