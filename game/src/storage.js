// Emberfall Harbor — storage.js
// High scores and medals, persisted in localStorage. Every access is
// wrapped in try/catch so a disabled or blocked storage never breaks the game.

'use strict';

var Storage = {
  KEY: 'emberfall-harbor-v1',

  load: function () {
    try {
      var raw = window.localStorage.getItem(this.KEY);
      if (!raw) return { best: 0, scores: [], medals: {} };
      var data = JSON.parse(raw);
      return {
        best: typeof data.best === 'number' ? data.best : 0,
        scores: Array.isArray(data.scores) ? data.scores : [],
        medals: data.medals && typeof data.medals === 'object' ? data.medals : {},
      };
    } catch (e) {
      return { best: 0, scores: [], medals: {} };
    }
  },

  save: function (data) {
    try {
      window.localStorage.setItem(this.KEY, JSON.stringify(data));
    } catch (e) {
      // Storage unavailable: the game keeps running without persistence.
    }
  },

  // Record a finished run. Returns the rank (1-based) of this score, or -1.
  recordRun: function (score, wave, kills) {
    var data = this.load();
    var entry = { score: score, wave: wave, kills: kills, date: new Date().toISOString().slice(0, 10) };
    data.scores.push(entry);
    data.scores.sort(function (a, b) { return b.score - a.score; });
    data.scores = data.scores.slice(0, 5);
    if (score > data.best) data.best = score;
    for (var id in G.medals) {
      if (G.medals[id]) data.medals[id] = true;
    }
    this.save(data);
    var rank = -1;
    for (var i = 0; i < data.scores.length; i++) {
      if (data.scores[i] === entry) { rank = i + 1; break; }
    }
    return rank;
  },

  best: function () {
    return this.load().best;
  },

  topScores: function () {
    return this.load().scores;
  },

  earnedMedals: function () {
    return this.load().medals;
  },
};
