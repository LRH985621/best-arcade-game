// Emberfall Harbor — entities.js
// Player skiff, the 10 ash-creature kinds, player bullets, enemy bullets
// and the 3 rotating bosses. All sprites are drawn in render.js; this file
// owns movement, firing, collisions and death.

'use strict';

// ---------------------------------------------------------------- player

function createPlayer() {
  return {
    x: VIEW_W / 2,
    y: VIEW_H - 120,
    vx: 0,
    vy: 0,
    radius: CFG.playerRadius,
    aim: -Math.PI / 2,
    fireTimer: 0,
    dashTimer: 0, // time left in the dash itself
    dashCooldown: 0,
    invuln: 0, // seconds of invulnerability
    alive: true,
    tilt: 0,
    shots: 0, // upgrade level: extra projectiles
    fireRateLv: 0,
    magnetLv: 0,
    dashLv: 0,
    greedLv: 0,
    flame: 0, // engine flame animation phase
  };
}

function playerFireRate() {
  return CFG.playerFireRate * Math.pow(0.75, G.player.fireRateLv);
}

function playerBulletCount() {
  return 1 + G.player.shots;
}

function updatePlayer(dt) {
  var p = G.player;
  if (!p || !p.alive) return;
  var mv = Input.moveVector();
  var dashing = p.dashTimer > 0;
  var speed = CFG.playerSpeed;
  if (dashing) speed = CFG.dashSpeed;
  p.vx = mv.x * speed;
  p.vy = mv.y * speed;
  p.x = clamp(p.x + p.vx * dt, 24, VIEW_W - 24);
  p.y = clamp(p.y + p.vy * dt, 90, VIEW_H - 24);
  p.tilt += ((mv.x * 0.35) - p.tilt) * Math.min(1, dt * 10);
  p.flame += dt * (dashing ? 30 : 14);

  // Aim at the mouse.
  p.aim = Math.atan2(Input.mouseY - p.y, Input.mouseX - p.x);

  // Dash: Space / Shift, short invulnerability, hurts enemies it passes.
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    if (p.dashLv > 0) dashDamage();
  }
  if (Input.dashPressed() && p.dashCooldown <= 0 && (mv.x !== 0 || mv.y !== 0)) {
    p.dashTimer = CFG.dashTime;
    p.dashCooldown = CFG.dashCooldown * Math.pow(0.65, p.dashLv);
    p.invuln = Math.max(p.invuln, CFG.dashInvuln);
    AudioSys.dash();
    addParticles(p.x, p.y, 10, '#7fe7ff', 160, 0.4);
  }
  if (p.invuln > 0) p.invuln -= dt;

  // Fire while the mouse button is held.
  p.fireTimer -= dt;
  if (Input.mouseDown && p.fireTimer <= 0) {
    p.fireTimer = playerFireRate();
    firePlayerBullets();
  }
}

function firePlayerBullets() {
  var p = G.player;
  var n = playerBulletCount();
  var spread = 0.09;
  for (var i = 0; i < n; i++) {
    var off = (i - (n - 1) / 2) * spread;
    var a = p.aim + off;
    G.bullets.push({
      x: p.x + Math.cos(a) * 22,
      y: p.y + Math.sin(a) * 22,
      vx: Math.cos(a) * CFG.bulletSpeed,
      vy: Math.sin(a) * CFG.bulletSpeed,
      damage: CFG.bulletDamage,
      radius: CFG.bulletRadius,
      life: 1.2,
    });
  }
  G.shotsFired++;
  AudioSys.shoot();
}

// A dashing skiff rams enemies it passes through.
function dashDamage() {
  var p = G.player;
  for (var i = G.enemies.length - 1; i >= 0; i--) {
    var e = G.enemies[i];
    if (dist2(p.x, p.y, e.x, e.y) < (p.radius + e.radius + 8) * (p.radius + e.radius + 8)) {
      damageEnemy(e, 2, true);
    }
  }
  if (G.boss && dist2(p.x, p.y, G.boss.x, G.boss.y) < (p.radius + G.boss.radius) * (p.radius + G.boss.radius)) {
    damageBoss(2);
  }
}

// ---------------------------------------------------------------- enemies

function spawnEnemy(kind, x, y, elite, rng) {
  var def = ENEMIES.filter(function (d) { return d.kind === kind; })[0] || ENEMIES[0];
  var hp = def.hp;
  if (elite) hp = Math.round(hp * CFG.eliteHpMult);
  var e = {
    kind: def.kind,
    name: def.name,
    x: x,
    y: y,
    vx: 0,
    vy: def.speed,
    hp: hp,
    maxHp: hp,
    speed: def.speed * (elite ? CFG.eliteSpeedMult : 1),
    radius: def.radius * (elite ? 1.25 : 1),
    score: def.score * (elite ? CFG.eliteScoreMult : 1),
    color: def.color,
    move: def.move,
    shoot: def.shoot,
    elite: !!elite,
    t: 0, // age in seconds
    phase: rng ? rng() * Math.PI * 2 : Math.random() * Math.PI * 2,
    shootTimer: 1 + Math.random() * 1.5,
    blink: 0, // wraith fade timer
    hitFlash: 0,
    dead: false,
  };
  G.enemies.push(e);
  return e;
}

function enemyMove(e, dt) {
  var p = G.player;
  e.t += dt;
  switch (e.move) {
    case 'drift':
      e.y += e.speed * dt;
      e.x += Math.sin(e.t * 1.4 + e.phase) * 22 * dt;
      break;
    case 'sine':
      e.y += e.speed * dt;
      e.x += Math.sin(e.t * 3.2 + e.phase) * 110 * dt;
      break;
    case 'zigzag':
      e.y += e.speed * dt;
      e.x += (Math.sin(e.t * 5 + e.phase) > 0 ? 1 : -1) * 120 * dt;
      break;
    case 'slow':
      e.y += e.speed * dt;
      break;
    case 'pulse':
      e.y += e.speed * dt;
      e.radius += Math.sin(e.t * 4) * 0.4;
      break;
    case 'blink':
      e.y += e.speed * 0.7 * dt;
      e.blink += dt;
      if (e.blink > 2.2) {
        e.blink = 0;
        e.x = clamp(e.x + (Math.random() - 0.5) * 260, 30, VIEW_W - 30);
        addParticles(e.x, e.y, 8, '#b9a7ff', 120, 0.35);
      }
      break;
    case 'sweep':
      e.y += e.speed * 0.25 * dt;
      e.x += Math.cos(e.t * 1.8 + e.phase) * 240 * dt;
      break;
    case 'serpent':
      e.y += e.speed * dt;
      e.x += Math.sin(e.t * 2.4 + e.phase) * 150 * dt;
      break;
    case 'orbit':
      if (p && p.alive) {
        var a = Math.atan2(p.y - e.y, p.x - e.x) + 1.6;
        e.x += Math.cos(a) * e.speed * dt;
        e.y += Math.sin(a) * e.speed * dt;
      } else {
        e.y += e.speed * dt;
      }
      break;
    default:
      e.y += e.speed * dt;
  }
  e.x = clamp(e.x, 16, VIEW_W - 16);
}

function enemyShoot(e, dt) {
  if (!e.shoot) return;
  e.shootTimer -= dt;
  if (e.shootTimer > 0) return;
  e.shootTimer = e.kind === 'crab' ? 2.6 : e.kind === 'golem' ? 2.2 : 1.8;
  var p = G.player;
  var a = p && p.alive ? Math.atan2(p.y - e.y, p.x - e.x) : Math.PI / 2;
  var spd = 190 + G.wave * 6;
  if (e.shoot === 'single') {
    spawnEBullet(e.x, e.y + e.radius, Math.cos(a) * spd, Math.sin(a) * spd);
  } else if (e.shoot === 'triple') {
    for (var i = -1; i <= 1; i++) spawnEBullet(e.x, e.y + e.radius, Math.cos(a + i * 0.35) * spd, Math.sin(a + i * 0.35) * spd);
  } else if (e.shoot === 'burst') {
    for (var k = 0; k < 6; k++) {
      var ba = (k / 6) * Math.PI * 2;
      spawnEBullet(e.x, e.y, Math.cos(ba) * 150, Math.sin(ba) * 150);
    }
  } else if (e.shoot === 'aimed') {
    spawnEBullet(e.x, e.y + e.radius, Math.cos(a) * (spd + 60), Math.sin(a) * (spd + 60));
  } else if (e.shoot === 'trail') {
    spawnEBullet(e.x, e.y, 0, 170);
  } else if (e.shoot === 'drop') {
    spawnEBullet(e.x, e.y + e.radius, 0, 220);
  }
  AudioSys.enemyShoot();
}

function spawnEBullet(x, y, vx, vy) {
  G.ebullets.push({ x: x, y: y, vx: vx, vy: vy, radius: 7, grazed: false, t: 0 });
}

// Damage an enemy; returns true when it died.
function damageEnemy(e, dmg, silent) {
  e.hp -= dmg;
  e.hitFlash = 0.09;
  if (e.hp > 0) {
    if (!silent) AudioSys.hit();
    return false;
  }
  killEnemy(e);
  return true;
}

function killEnemy(e) {
  e.dead = true;
  G.kills++;
  var greed = 1 + 0.25 * (G.player ? G.player.greedLv : 0);
  var gained = Math.round(e.score * G.mult * greed);
  G.score += gained;
  addFloatText(e.x, e.y, '+' + gained, '#ffd23c', 15);
  addParticles(e.x, e.y, e.elite ? 26 : 14, e.color, 240, 0.6);
  G.hitStop = Math.max(G.hitStop, CFG.hitStopKill);
  G.shake = Math.max(G.shake, 4);
  AudioSys.explode(e.elite);
  if (e.elite) G.elitesKilled++;
  // Spark jelly explodes into a ring of bullets when it dies.
  if (e.kind === 'jelly') {
    for (var k = 0; k < 8; k++) {
      var a = (k / 8) * Math.PI * 2;
      spawnEBullet(e.x, e.y, Math.cos(a) * 130, Math.sin(a) * 130);
    }
  }
  // Ember pickups: 1-3 embers, more for elites.
  var n = e.elite ? 3 : 1 + (Math.random() < 0.4 ? 1 : 0);
  for (var i = 0; i < n; i++) {
    G.pickups.push({
      x: e.x + (Math.random() - 0.5) * 30,
      y: e.y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 60,
      vy: 40 + Math.random() * 40,
      value: CFG.pickupValue,
      t: Math.random() * 6,
      magnet: false,
    });
  }
  checkMedals();
}

// ---------------------------------------------------------------- bosses

function spawnBoss(kindIdx) {
  var def = BOSSES[kindIdx % BOSSES.length];
  var hp = Math.round(def.hp * (1 + (G.wave - 5) * 0.08));
  var b = {
    kind: def.kind,
    name: def.name,
    x: VIEW_W / 2,
    y: -90,
    vx: 0,
    vy: 60,
    hp: hp,
    maxHp: hp,
    radius: def.radius,
    color: def.color,
    score: def.score,
    attack: def.attack,
    t: 0,
    attackTimer: 2.5,
    state: 'enter',
    stateT: 0,
    hitFlash: 0,
    dead: false,
  };
  G.boss = b;
  G.bossKind = def.kind;
  G.bossMaxHp = hp;
  G.bossWarnT = 2.2;
  addFloatText(VIEW_W / 2, 200, def.intro, '#ff5a3c', 20);
  AudioSys.bossWarn();
  return b;
}

function updateBoss(dt) {
  var b = G.boss;
  if (!b) return;
  b.t += dt;
  if (b.state === 'enter') {
    b.y += 60 * dt;
    if (b.y >= 130) { b.state = 'fight'; b.stateT = 0; }
    return;
  }
  b.stateT += dt;
  var p = G.player;
  if (b.attack === 'rings') {
    b.x = VIEW_W / 2 + Math.sin(b.t * 0.7) * 320;
    b.y = 130 + Math.sin(b.t * 1.3) * 24;
    b.attackTimer -= dt;
    if (b.attackTimer <= 0) {
      b.attackTimer = 1.7;
      var n = 14 + Math.floor(G.wave / 5);
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2 + b.t;
        spawnEBullet(b.x, b.y, Math.cos(a) * 150, Math.sin(a) * 150);
      }
      AudioSys.enemyShoot();
    }
  } else if (b.attack === 'charge') {
    if (b.stateT < 1.2) {
      // Telegraph: drift toward the player's x.
      if (p) b.x += clamp(p.x - b.x, -220 * dt, 220 * dt);
      b.y += (130 - b.y) * dt;
    } else if (b.stateT < 1.9) {
      // Charge down at the skiff.
      b.y += 620 * dt;
      b.x += clamp((p ? p.x : b.x) - b.x, -140 * dt, 140 * dt);
      if (b.y > VIEW_H - 60) { b.stateT = 0; b.y = VIEW_H - 60; }
    } else {
      b.y -= 300 * dt;
      if (b.y <= 130) { b.stateT = 0; b.y = 130; }
    }
    b.attackTimer -= dt;
    if (b.attackTimer <= 0) {
      b.attackTimer = 3.2;
      spawnEnemy('wasp', b.x - 80, b.y + 30, false);
      spawnEnemy('wasp', b.x + 80, b.y + 30, false);
      AudioSys.enemyShoot();
    }
  } else if (b.attack === 'sweep') {
    b.x = VIEW_W / 2 + Math.sin(b.t * 0.55) * 380;
    b.y = 120 + Math.sin(b.t * 0.9) * 40;
    b.attackTimer -= dt;
    if (b.attackTimer <= 0) {
      b.attackTimer = 0.55;
      var pa = p && p.alive ? Math.atan2(p.y - b.y, p.x - b.x) : Math.PI / 2;
      for (var k = -1; k <= 1; k++) {
        spawnEBullet(b.x, b.y + 20, Math.cos(pa + k * 0.18) * 260, Math.sin(pa + k * 0.18) * 260);
      }
      AudioSys.enemyShoot();
    }
  }
  if (b.hitFlash > 0) b.hitFlash -= dt;
}

function damageBoss(dmg) {
  var b = G.boss;
  if (!b) return;
  b.hp -= dmg;
  b.hitFlash = 0.08;
  AudioSys.hit();
  if (b.hp <= 0) killBoss();
}

function killBoss() {
  var b = G.boss;
  G.bossesKilled++;
  var greed = 1 + 0.25 * (G.player ? G.player.greedLv : 0);
  var gained = Math.round((b.score + CFG.bossKillBonus) * G.mult * greed);
  G.score += gained;
  addFloatText(b.x, b.y, 'BOSS SUNK! +' + gained, '#ffd23c', 26);
  addParticles(b.x, b.y, 90, b.color, 420, 1.1);
  addParticles(b.x, b.y, 40, '#ffffff', 300, 0.8);
  G.hitStop = CFG.hitStopBoss;
  G.shake = Math.max(G.shake, CFG.shakeBoss);
  AudioSys.explode(true);
  for (var i = 0; i < 8; i++) {
    G.pickups.push({
      x: b.x + (Math.random() - 0.5) * 160,
      y: b.y + (Math.random() - 0.5) * 60,
      vx: (Math.random() - 0.5) * 80,
      vy: 60 + Math.random() * 60,
      value: CFG.pickupValue * 2,
      t: Math.random() * 6,
      magnet: false,
    });
  }
  G.boss = null;
  G.bossKind = null;
  checkMedals();
}

// ---------------------------------------------------------------- bullets & pickups

function updateBullets(dt) {
  for (var i = G.bullets.length - 1; i >= 0; i--) {
    var b = G.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > VIEW_W + 20 || b.y < -20 || b.y > VIEW_H + 20) {
      G.bullets.splice(i, 1);
      continue;
    }
    // Hit enemies.
    var consumed = false;
    for (var j = G.enemies.length - 1; j >= 0; j--) {
      var e = G.enemies[j];
      if (e.dead) continue;
      var rr = b.radius + e.radius;
      if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
        G.shotsHit++;
        addParticles(b.x, b.y, 4, '#ffe9a8', 140, 0.25);
        damageEnemy(e, b.damage);
        consumed = true;
        break;
      }
    }
    if (consumed) { G.bullets.splice(i, 1); continue; }
    // Hit the boss.
    if (G.boss) {
      var bb = G.boss;
      var rrb = b.radius + bb.radius;
      if (dist2(b.x, b.y, bb.x, bb.y) < rrb * rrb) {
        G.shotsHit++;
        addParticles(b.x, b.y, 4, '#ffe9a8', 140, 0.25);
        damageBoss(b.damage);
        G.bullets.splice(i, 1);
      }
    }
  }
}

function updateEBullets(dt) {
  var p = G.player;
  for (var i = G.ebullets.length - 1; i >= 0; i--) {
    var b = G.ebullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.t += dt;
    if (b.x < -24 || b.x > VIEW_W + 24 || b.y < -24 || b.y > VIEW_H + 24 || b.t > 9) {
      G.ebullets.splice(i, 1);
      continue;
    }
    if (!p || !p.alive) continue;
    var d2 = dist2(b.x, b.y, p.x, p.y);
    var hitR = b.radius + p.radius - 4;
    if (d2 < hitR * hitR) {
      if (p.invuln > 0 || p.dashTimer > 0) {
        // Invulnerable: the bullet fizzles.
        addParticles(b.x, b.y, 5, '#7fe7ff', 120, 0.3);
        G.ebullets.splice(i, 1);
        continue;
      }
      G.ebullets.splice(i, 1);
      hurtPlayer('struck by an ember shot');
      continue;
    }
    // Graze: passes close but misses.
    var grazeR = CFG.grazeRadius;
    if (!b.grazed && d2 < grazeR * grazeR) {
      b.grazed = true;
      G.grazes++;
      G.combo = Math.min(G.combo + CFG.comboPerGraze, 200);
      G.comboTimer = CFG.comboWindow;
      G.bestCombo = Math.max(G.bestCombo, G.combo);
      var gained = Math.round(CFG.grazeScore * G.mult);
      G.score += gained;
      addFloatText(p.x, p.y - 26, 'GRAZE +' + gained, '#7fe7ff', 13);
      AudioSys.graze();
      checkMedals();
    }
  }
}

function updatePickups(dt) {
  var p = G.player;
  var magnetR = CFG.pickupMagnet * (1 + 0.6 * (p ? p.magnetLv : 0));
  for (var i = G.pickups.length - 1; i >= 0; i--) {
    var k = G.pickups[i];
    k.t += dt;
    if (p && p.alive) {
      var d = Math.sqrt(dist2(k.x, k.y, p.x, p.y));
      if (d < magnetR || k.magnet) {
        k.magnet = true;
        var a = Math.atan2(p.y - k.y, p.x - k.x);
        k.vx += Math.cos(a) * 900 * dt;
        k.vy += Math.sin(a) * 900 * dt;
        k.vx *= 0.94;
        k.vy *= 0.94;
      }
    }
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    if (p && p.alive && dist2(k.x, k.y, p.x, p.y) < (p.radius + 14) * (p.radius + 14)) {
      var greed = 1 + 0.25 * p.greedLv;
      var v = Math.round(k.value * greed);
      G.embers += v;
      G.embersEarned += v;
      G.score += v;
      addFloatText(k.x, k.y, '+' + v, '#ffb347', 12);
      AudioSys.pickup();
      G.pickups.splice(i, 1);
      continue;
    }
    if (k.y > VIEW_H + 20 || k.t > 14) G.pickups.splice(i, 1);
  }
}

// ---------------------------------------------------------------- damage & death

function hurtPlayer(cause) {
  var p = G.player;
  if (!p || !p.alive || p.invuln > 0) return;
  G.lives--;
  G.combo = 0;
  G.mult = 1;
  G.flash = 1;
  G.shake = Math.max(G.shake, CFG.shakeHit);
  addParticles(p.x, p.y, 30, '#ff5a3c', 320, 0.7);
  AudioSys.hurt();
  if (G.lives <= 0) {
    p.alive = false;
    G.deathCause = cause;
    addParticles(p.x, p.y, 80, '#ff7a3c', 420, 1.2);
    G.shake = Math.max(G.shake, CFG.shakeDeath);
    gameOver();
  } else {
    p.invuln = 1.6;
    p.x = VIEW_W / 2;
    p.y = VIEW_H - 120;
  }
}

function checkEnemyCollisions() {
  var p = G.player;
  if (!p || !p.alive) return;
  for (var i = G.enemies.length - 1; i >= 0; i--) {
    var e = G.enemies[i];
    if (e.dead) continue;
    var rr = p.radius + e.radius - 2;
    if (dist2(p.x, p.y, e.x, e.y) < rr * rr) {
      if (p.invuln > 0 || p.dashTimer > 0) {
        damageEnemy(e, 3, true);
        continue;
      }
      killEnemy(e);
      hurtPlayer('rammed by a ' + e.name);
      return;
    }
  }
  if (G.boss) {
    var b = G.boss;
    var rrb = p.radius + b.radius - 6;
    if (dist2(p.x, p.y, b.x, b.y) < rrb * rrb) {
      if (p.invuln <= 0 && p.dashTimer <= 0) hurtPlayer('crushed by ' + b.name);
    }
  }
}

function updateEnemies(dt) {
  for (var i = G.enemies.length - 1; i >= 0; i--) {
    var e = G.enemies[i];
    if (e.dead) { G.enemies.splice(i, 1); continue; }
    enemyMove(e, dt);
    enemyShoot(e, dt);
    if (e.hitFlash > 0) e.hitFlash -= dt;
    // Slipped past the harbor: it escapes, no score.
    if (e.y > VIEW_H + 40) {
      G.enemies.splice(i, 1);
    }
  }
}

// ---------------------------------------------------------------- medals

function checkMedals() {
  for (var i = 0; i < MEDALS.length; i++) {
    var m = MEDALS[i];
    if (!G.medals[m.id] && m.test()) {
      G.medals[m.id] = true;
      G.medalsNew.push(m.id);
      addFloatText(VIEW_W / 2, 120, 'MEDAL: ' + m.name, '#ffd23c', 20);
      AudioSys.medal();
    }
  }
}
