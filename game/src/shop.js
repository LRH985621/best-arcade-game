// Emberfall Harbor — shop.js
// The between-wave upgrade shop: 6 upgrades, 3 levels each, bought with
// embers. Keys 1-6 or mouse click. Applies immediately to the player.

'use strict';

var ShopState = {
  levels: {}, // upgrade id -> level 0..3
  selected: 0, // keyboard selection index

  reset: function () {
    this.levels = {};
    for (var i = 0; i < UPGRADES.length; i++) this.levels[UPGRADES[i].id] = 0;
    this.selected = 0;
  },

  level: function (id) {
    return this.levels[id] || 0;
  },

  cost: function (upg) {
    var lv = this.level(upg.id);
    if (lv >= upg.max) return null; // maxed out
    return upg.costs[lv];
  },

  canBuy: function (upg) {
    var c = this.cost(upg);
    return c !== null && G.embers >= c;
  },

  buy: function (index) {
    var upg = UPGRADES[index];
    if (!upg) return false;
    if (!this.canBuy(upg)) {
      AudioSys.denied();
      return false;
    }
    var c = this.cost(upg);
    G.embers -= c;
    this.levels[upg.id]++;
    this.apply(upg.id);
    AudioSys.buy();
    addParticles(VIEW_W / 2, VIEW_H / 2, 24, '#ffd23c', 260, 0.6);
    return true;
  },

  apply: function (id) {
    var p = G.player;
    if (!p) return;
    var lv = this.level(id);
    if (id === 'twin') p.shots = lv;
    else if (id === 'rapid') p.fireRateLv = lv;
    else if (id === 'hull') {
      G.maxLives = Math.min(5, 3 + lv);
      G.lives = Math.min(G.maxLives, G.lives + 1);
    } else if (id === 'magnet') p.magnetLv = lv;
    else if (id === 'dash') p.dashLv = lv;
    else if (id === 'greed') p.greedLv = lv;
  },
};

function openShop() {
  if (G.mode !== 'playing') return;
  G.mode = 'shop';
  G.shopOpen = true;
  ShopState.selected = 0;
}

function closeShop() {
  G.mode = 'playing';
  G.shopOpen = false;
}

// Handle shop keys and clicks. Returns true when the input was consumed.
function shopInput() {
  var consumed = false;
  for (var i = 0; i < 6; i++) {
    if (Input.pressed['Digit' + (i + 1)] || Input.pressed['Numpad' + (i + 1)]) {
      ShopState.buy(i);
      consumed = true;
    }
  }
  if (Input.pressed['ArrowUp'] || Input.pressed['KeyW']) {
    ShopState.selected = (ShopState.selected + UPGRADES.length - 1) % UPGRADES.length;
    consumed = true;
  }
  if (Input.pressed['ArrowDown'] || Input.pressed['KeyS']) {
    ShopState.selected = (ShopState.selected + 1) % UPGRADES.length;
    consumed = true;
  }
  if (Input.pressed['Enter'] || Input.pressed['Space']) {
    ShopState.buy(ShopState.selected);
    consumed = true;
  }
  if (Input.pressed['Escape'] || Input.pressed['KeyC']) {
    closeShop();
    consumed = true;
  }
  if (Input.mousePressed) {
    var hit = shopHitTest(Input.mouseX, Input.mouseY);
    if (hit >= 0) {
      ShopState.buy(hit);
      consumed = true;
    } else if (Input.mouseY > VIEW_H - 90) {
      closeShop();
      consumed = true;
    }
  }
  return consumed;
}

// Which shop card (0..5) the point is over, or -1.
function shopHitTest(x, y) {
  for (var i = 0; i < UPGRADES.length; i++) {
    var r = shopCardRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

// Layout of one shop card, shared by input and render.
function shopCardRect(i) {
  var col = i % 3;
  var row = Math.floor(i / 3);
  var w = 340, h = 150, gap = 24;
  var totalW = 3 * w + 2 * gap;
  var x = (VIEW_W - totalW) / 2 + col * (w + gap);
  var y = 210 + row * (h + gap);
  return { x: x, y: y, w: w, h: h };
}
