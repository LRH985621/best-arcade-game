// Emberfall Harbor — input.js
// Keyboard + mouse input. Tracks held keys, mouse position (canvas space)
// and click events the state machine consumes each frame.

'use strict';

var Input = {
  keys: {}, // code -> true while held
  pressed: {}, // code -> true only on the frame it went down
  mouseX: VIEW_W / 2,
  mouseY: VIEW_H / 2 - 160,
  mouseDown: false,
  mousePressed: false, // true only on the frame the button went down
  mouseReleased: false,
  canvas: null,
  scaleX: 1,
  scaleY: 1,
  offsetX: 0,
  offsetY: 0,

  init: function (canvas) {
    this.canvas = canvas;
    var self = this;
    window.addEventListener('keydown', function (e) {
      if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
      if (!self.keys[e.code]) self.pressed[e.code] = true;
      self.keys[e.code] = true;
      if (e.code === 'KeyM') G.muted = !G.muted;
    });
    window.addEventListener('keyup', function (e) {
      self.keys[e.code] = false;
    });
    window.addEventListener('blur', function () {
      self.keys = {};
      self.mouseDown = false;
    });
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      self.mouseX = (e.clientX - r.left) * (VIEW_W / r.width);
      self.mouseY = (e.clientY - r.top) * (VIEW_H / r.height);
    });
    canvas.addEventListener('mousedown', function (e) {
      if (e.button === 0) {
        self.mouseDown = true;
        self.mousePressed = true;
      }
      var r = canvas.getBoundingClientRect();
      self.mouseX = (e.clientX - r.left) * (VIEW_W / r.width);
      self.mouseY = (e.clientY - r.top) * (VIEW_H / r.height);
    });
    window.addEventListener('mouseup', function (e) {
      if (e.button === 0) {
        self.mouseDown = false;
        self.mouseReleased = true;
      }
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  },

  // Movement vector from WASD or arrow keys, normalized.
  moveVector: function () {
    var x = 0, y = 0;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) x += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) y -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) y += 1;
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    return { x: x, y: y };
  },

  dashPressed: function () {
    return this.pressed['Space'] || this.pressed['ShiftLeft'] || this.pressed['ShiftRight'];
  },

  // Clear the one-frame edge flags at the end of each frame.
  endFrame: function () {
    this.pressed = {};
    this.mousePressed = false;
    this.mouseReleased = false;
  },
};
