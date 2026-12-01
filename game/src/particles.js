// Emberfall Harbor — particles.js
// Particles, floating score texts, screen shake and hit-stop. Pure juice:
// explosions, engine trails, ember sparks and the damage flash.

'use strict';

function addParticles(x, y, n, color, speed, life) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2;
    var s = speed * (0.3 + Math.random() * 0.7);
    G.particles.push({
      x: x,
      y: y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: life * (0.5 + Math.random() * 0.5),
      maxLife: life,
      size: 2 + Math.random() * 3.5,
      color: color,
    });
  }
}

function addFloatText(x, y, text, color, size) {
  G.texts.push({ x: x, y: y, text: text, color: color, size: size || 14, life: 1.2, maxLife: 1.2 });
}

function updateParticles(dt) {
  for (var i = G.particles.length - 1; i >= 0; i--) {
    var p = G.particles[i];
    p.life -= dt;
    if (p.life <= 0) { G.particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
  }
  for (var j = G.texts.length - 1; j >= 0; j--) {
    var t = G.texts[j];
    t.life -= dt;
    t.y -= 34 * dt;
    if (t.life <= 0) G.texts.splice(j, 1);
  }
  // Screen shake decays.
  if (G.shakeT > 0) {
    G.shakeT -= dt;
    if (G.shakeT <= 0) G.shake = 0;
  } else if (G.shake > 0) {
    G.shake = Math.max(0, G.shake - dt * 30);
  }
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.2);
  if (G.hitStop > 0) G.hitStop -= dt;
}

// Screen shake offset for this frame.
function shakeOffset() {
  if (G.shake <= 0) return { x: 0, y: 0 };
  return {
    x: (Math.random() - 0.5) * G.shake,
    y: (Math.random() - 0.5) * G.shake,
  };
}
