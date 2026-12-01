// Emberfall Harbor — main.js
// Main loop and state machine: menu / playing / shop / gameover / paused.
// Owns the animation frame, per-frame updates, input routing and the
// game-over transition. Instant restart on R.

'use strict';

var Main = {
  canvas: null,
  ctx: null,
  lastT: 0,
  started: false,

  init: function () {
    var canvas = document.getElementById('game');
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    Input.init(canvas);
    Render.init(this.ctx);
    ShopState.reset();
    G.player = createPlayer();
    window.addEventListener('error', function (e) {
      G.errors.push(String(e.message || e.error));
    });
    // Screenshot staging: ?shot=title|play|shop|gameover
    var params = new URLSearchParams(window.location.search);
    var shot = params.get('shot');
    if (shot) {
      G.shotMode = shot;
      Shots.setup(shot);
    }
    this.lastT = performance.now();
    var self = this;
    requestAnimationFrame(function (t) { self.frame(t); });
  },

  frame: function (t) {
    var dt = Math.min(0.033, (t - this.lastT) / 1000);
    this.lastT = t;
    if (!G.frozen) {
      G.time += dt;
      this.update(dt);
    }
    Render.draw();
    AudioSys.setMuted(G.muted);
    Input.endFrame();
    var self = this;
    requestAnimationFrame(function (tt) { self.frame(tt); });
  },

  update: function (dt) {
    // Hit-stop: freeze the world briefly after a kill for punch.
    if (G.hitStop > 0) {
      G.hitStop -= dt;
      return;
    }
    if (G.mode === 'menu') {
      this.updateMenu(dt);
    } else if (G.mode === 'playing') {
      G.playTime += dt;
      updatePlayer(dt);
      updateEnemies(dt);
      updateBoss(dt);
      updateBullets(dt);
      updateEBullets(dt);
      updatePickups(dt);
      updateParticles(dt);
      updateCombo(dt);
      updateWaves(dt);
      checkEnemyCollisions();
      this.updateDashGhosts(dt);
      if (G.bossWarnT > 0) G.bossWarnT -= dt;
      if (Input.pressed['KeyP'] || Input.pressed['Escape']) {
        G.prevMode = 'playing';
        G.mode = 'paused';
      }
      AudioSys.updateMusic(dt);
    } else if (G.mode === 'shop') {
      updateParticles(dt);
      shopInput();
      AudioSys.updateMusic(dt);
    } else if (G.mode === 'paused') {
      if (Input.pressed['KeyP'] || Input.pressed['Escape'] || Input.mousePressed) {
        G.mode = 'playing';
      }
    } else if (G.mode === 'gameover') {
      updateParticles(dt);
      if (Input.pressed['KeyR'] || Input.pressed['Enter'] || Input.mousePressed) {
        this.startRun();
      }
    }
  },

  updateMenu: function (dt) {
    updateParticles(dt);
    if (Input.pressed['Enter'] || Input.mousePressed) {
      AudioSys.ensure();
      this.startRun();
    }
  },

  updateDashGhosts: function (dt) {
    var p = G.player;
    if (p && p.dashTimer > 0) {
      G.dashGhosts.push({ x: p.x, y: p.y, tilt: p.tilt, life: 0.3 });
    }
    for (var i = G.dashGhosts.length - 1; i >= 0; i--) {
      G.dashGhosts[i].life -= dt;
      if (G.dashGhosts[i].life <= 0) G.dashGhosts.splice(i, 1);
    }
  },

  startRun: function () {
    resetRun();
    G.runRank = -1; // no recorded rank until this run ends
    G.mode = 'playing';
    AudioSys.ensure();
    addFloatText(VIEW_W / 2, 300, 'DEFEND THE HARBOR', '#ffd23c', 24);
  },
};

// Game over: freeze play, record the run, show the settlement screen.
function gameOver() {
  G.mode = 'gameover';
  G.shopOpen = false;
  var rank = Storage.recordRun(G.score, G.wave, G.kills);
  G.runRank = rank;
  AudioSys.gameOver();
}

window.addEventListener('DOMContentLoaded', function () {
  Main.init();
});
