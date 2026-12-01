// Emberfall Harbor — hud.js
// The heads-up display: score at the top, lamp lives in a corner, the wave
// number, the combo multiplier bar and the boss health bar when a boss fights.

'use strict';

var Hud = {
  draw: function (ctx) {
    // Top bar: score center, wave left, embers right.
    ctx.fillStyle = 'rgba(6,10,28,0.55)';
    ctx.fillRect(0, 0, VIEW_W, 52);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7fe7ff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('WAVE ' + Math.max(1, G.wave), 18, 34);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '15px sans-serif';
    var stateLabel = G.mode === 'shop' ? 'HARBOR SHOP' : G.waveState === 'boss' ? 'BOSS' : G.waveState === 'idle' ? 'NEXT WAVE...' : 'NIGHT WATCH';
    ctx.fillText('· ' + stateLabel, 132, 34);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('SCORE ' + G.score, VIEW_W / 2, 36);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('EMBERS ' + G.embers, VIEW_W - 18, 34);
    // Combo multiplier bar under the score.
    var barW = 220, barH = 10;
    var bx = VIEW_W / 2 - barW / 2;
    var by = 44;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(bx, by, barW, barH);
    var frac = G.comboTimer > 0 ? G.comboTimer / CFG.comboWindow : 0;
    ctx.fillStyle = G.mult >= 4 ? '#ff5a3c' : '#7fe7ff';
    ctx.fillRect(bx, by, barW * frac, barH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('COMBO x' + G.mult.toFixed(1) + (G.combo > 0 ? '  (' + G.combo + ' grazes)' : '  — graze bullets to build combo'), VIEW_W / 2, by + 26);
    // Lives: lamps in the top-left corner, under the wave number.
    var lampY = 74;
    for (var i = 0; i < G.maxLives; i++) {
      var lx = 26 + i * 34;
      var lit = i < G.lives;
      ctx.fillStyle = lit ? '#ffe6aa' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(lx, lampY, 10, 0, Math.PI * 2);
      ctx.fill();
      if (lit) {
        ctx.fillStyle = 'rgba(255,230,170,0.3)';
        ctx.beginPath();
        ctx.arc(lx, lampY, 15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = lit ? '#ffd23c' : 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, lampY + 10);
      ctx.lineTo(lx, lampY + 18);
      ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '13px sans-serif';
    ctx.fillText('LAMPS (LIVES)', 18, lampY + 34);
    // Boss health bar at the bottom when a boss fights.
    if (G.boss) {
      var b = G.boss;
      var bw = 640, bh = 16;
      var bxx = VIEW_W / 2 - bw / 2;
      var byy = VIEW_H - 34;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(bxx - 4, byy - 22, bw + 8, 40);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff5a3c';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(b.name, VIEW_W / 2, byy - 6);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(bxx, byy, bw, bh);
      ctx.fillStyle = '#ff5a3c';
      ctx.fillRect(bxx, byy, bw * Math.max(0, b.hp / b.maxHp), bh);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(bxx, byy, bw, bh);
      ctx.textAlign = 'left';
    }
    // Boss warning banner.
    if (G.bossWarnT > 0) {
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, G.bossWarnT);
      ctx.fillStyle = '#ff5a3c';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('⚠ BOSS APPROACHES ⚠', VIEW_W / 2, 130);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
    // Dash hint at the bottom-left in play.
    if (G.mode === 'playing') {
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '13px sans-serif';
      var p = G.player;
      var dashReady = p && p.dashCooldown <= 0;
      ctx.fillText(dashReady ? 'SPACE — dash ready' : 'SPACE — dash recharging', 18, VIEW_H - 14);
      ctx.textAlign = 'right';
      ctx.fillText('M — mute    P — pause', VIEW_W - 18, VIEW_H - 14);
      ctx.textAlign = 'left';
    }
  },
};
