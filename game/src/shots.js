// Emberfall Harbor — shots.js
// Deterministic screenshot staging (?shot=title|play|shop|gameover).
// Each mode builds a fixed scene with a seeded RNG, runs a few simulated
// ticks so sprites sit mid-animation, then freezes the loop so the frame
// the screenshot takes is exactly the staged one. No player input needed.

'use strict';

var Shots = {
  setup: function (mode) {
    G.frozen = true;
    G.time = 0.4; // fixed time: prompt pulses sit at full brightness
    if (mode === 'title') {
      this.title();
    } else if (mode === 'play') {
      this.play();
    } else if (mode === 'shop') {
      this.shop();
    } else if (mode === 'gameover') {
      this.gameover();
    } else {
      this.title();
    }
  },

  title: function () {
    G.mode = 'menu';
    // A few drifting ash motes behind the title for atmosphere.
    var rng = rngFrom(7);
    for (var i = 0; i < 8; i++) {
      var e = spawnEnemy('mote', 80 + rng() * (VIEW_W - 160), 60 + rng() * 300, false, rng);
      e.t = rng() * 4;
    }
  },

  play: function () {
    resetRun();
    G.mode = 'playing';
    G.wave = 3;
    G.waveState = 'fighting';
    G.score = 2450;
    G.embers = 130;
    G.lives = 2;
    G.combo = 14;
    G.comboTimer = 3.2;
    G.mult = 2.0;
    G.kills = 38;
    G.grazes = 14;
    G.bestCombo = 14;
    var rng = rngFrom(20261202);
    var kinds = ['bat', 'wasp', 'mote', 'crab', 'jelly', 'kite', 'wraith', 'moth', 'eel', 'golem'];
    for (var i = 0; i < 14; i++) {
      var kind = kinds[i % kinds.length];
      var e = spawnEnemy(kind, 120 + rng() * (VIEW_W - 240), 90 + rng() * 300, i === 5, rng);
      e.t = rng() * 5;
      e.shootTimer = 1 + rng();
    }
    // Player bullets mid-flight toward the pack.
    var p = G.player;
    p.x = VIEW_W / 2;
    p.y = VIEW_H - 130;
    p.aim = -Math.PI / 2 + 0.15;
    for (var b = 0; b < 6; b++) {
      G.bullets.push({
        x: p.x + (b - 2.5) * 26,
        y: p.y - 60 - b * 46,
        vx: 0,
        vy: -CFG.bulletSpeed,
        damage: 1,
        radius: CFG.bulletRadius,
        life: 1.0,
      });
    }
    // Enemy bullets drifting down, one grazing the skiff.
    for (var k = 0; k < 8; k++) {
      G.ebullets.push({
        x: 200 + rng() * (VIEW_W - 400),
        y: 140 + rng() * 260,
        vx: (rng() - 0.5) * 60,
        vy: 170 + rng() * 60,
        radius: 7,
        grazed: k < 2,
        t: rng() * 2,
      });
    }
    G.ebullets.push({ x: p.x + 34, y: p.y - 20, vx: 0, vy: 180, radius: 7, grazed: true, t: 0.5 });
    // Ember pickups and explosion particles.
    for (var m = 0; m < 7; m++) {
      G.pickups.push({
        x: 200 + rng() * (VIEW_W - 400),
        y: 200 + rng() * 300,
        vx: 0,
        vy: 40,
        value: CFG.pickupValue,
        t: rng() * 4,
        magnet: false,
      });
    }
    addParticles(760, 220, 18, '#ff7a3c', 220, 0.7);
    addParticles(420, 300, 10, '#7fe7ff', 160, 0.5);
    addFloatText(760, 200, '+160', '#ffd23c', 15);
    addFloatText(p.x, p.y - 30, 'GRAZE +50', '#7fe7ff', 13);
  },

  shop: function () {
    resetRun();
    G.mode = 'shop';
    G.shopOpen = true;
    G.wave = 5;
    G.waveState = 'idle';
    G.score = 8200;
    G.embers = 240;
    G.lives = 3;
    G.kills = 96;
    G.bossesKilled = 1;
    ShopState.levels['twin'] = 1;
    ShopState.levels['rapid'] = 2;
    ShopState.apply('twin');
    ShopState.apply('rapid');
    ShopState.selected = 2;
    // A quiet harbor behind the shop panel.
    var rng = rngFrom(99);
    for (var i = 0; i < 4; i++) {
      var e = spawnEnemy('mote', 100 + rng() * (VIEW_W - 200), 400 + rng() * 200, false, rng);
      e.t = rng() * 4;
    }
  },

  gameover: function () {
    resetRun();
    G.mode = 'gameover';
    G.score = 18450;
    G.wave = 7;
    G.kills = 143;
    G.grazes = 62;
    G.bestCombo = 34;
    G.mult = 4.5;
    G.bossesKilled = 1;
    G.elitesKilled = 6;
    G.embersEarned = 960;
    G.embers = 120;
    G.playTime = 243;
    G.shotsFired = 420;
    G.shotsHit = 301;
    G.lives = 0;
    G.deathCause = 'rammed by a Coal Golem';
    G.medalsNew = ['firstblood', 'wave5', 'bossslayer'];
    G.medals = { firstblood: true, wave5: true, bossslayer: true };
    G.player.alive = false;
    addParticles(VIEW_W / 2, VIEW_H - 120, 40, '#ff7a3c', 300, 1.0);
    // Stage a fixed top-5 board for the screenshot (does not touch storage).
    var staged = [
      { score: 18450, wave: 7, kills: 143, date: '2026-12-02' },
      { score: 12100, wave: 5, kills: 98, date: '2026-12-02' },
      { score: 8300, wave: 4, kills: 61, date: '2026-12-02' },
      { score: 5400, wave: 3, kills: 44, date: '2026-12-02' },
      { score: 2100, wave: 2, kills: 19, date: '2026-12-02' },
    ];
    Storage.topScores = function () { return staged; };
  },
};
