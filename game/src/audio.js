/* audio.js — synthesized WebAudio sounds. No audio file is loaded;
   every blip is an oscillator built at play time. */
(function () {
  "use strict";

  var ER = window.ER;

  ER.soundOn = true;
  var audioCtx = null;

  /* Created lazily on the first user gesture, so autoplay rules never
     block the game. Safe to call before any gesture: it just does nothing. */
  ER.ensureAudio = function () {
    if (audioCtx) return audioCtx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    } catch (e) {
      audioCtx = null;
    }
    return audioCtx;
  };

  /* One short tone: frequency glide from f0 to f1 over dur seconds. */
  ER.tone = function (f0, f1, dur, type, vol, delay) {
    if (!ER.soundOn) return;
    var ctx = ER.ensureAudio();
    if (!ctx) return;
    try {
      if (ctx.state === "suspended") ctx.resume();
      var t0 = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(f0, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (e) { /* sound is decoration; never break the game. */ }
  };

  /* Named game sounds. */
  ER.playSound = function (name) {
    if (!ER.soundOn) return;
    if (name === "scan") {
      ER.tone(520, 1180, 0.5, "sine", 0.07);
      ER.tone(780, 1560, 0.4, "triangle", 0.04, 0.08);
    } else if (name === "discovery") {
      ER.tone(523, 523, 0.16, "triangle", 0.09);
      ER.tone(659, 659, 0.16, "triangle", 0.09, 0.13);
      ER.tone(784, 784, 0.3, "triangle", 0.1, 0.26);
      ER.tone(1046, 1046, 0.34, "sine", 0.06, 0.26);
    } else if (name === "hit") {
      ER.tone(160, 55, 0.25, "sawtooth", 0.1);
    } else if (name === "warn") {
      ER.tone(880, 880, 0.14, "square", 0.05);
      ER.tone(880, 880, 0.14, "square", 0.05, 0.2);
    } else if (name === "complete") {
      ER.tone(392, 392, 0.2, "triangle", 0.09);
      ER.tone(523, 523, 0.2, "triangle", 0.09, 0.16);
      ER.tone(659, 659, 0.2, "triangle", 0.09, 0.32);
      ER.tone(784, 784, 0.5, "triangle", 0.1, 0.48);
    } else if (name === "fail") {
      ER.tone(330, 110, 0.9, "sawtooth", 0.08);
      ER.tone(220, 82, 0.9, "triangle", 0.06, 0.1);
    } else if (name === "dock") {
      ER.tone(440, 660, 0.35, "sine", 0.08);
      ER.tone(660, 880, 0.35, "sine", 0.06, 0.2);
    }
  };

  /* Soft engine hum while thrusting: a low oscillator whose gain follows
     the thrust state. Created once, reused every frame. */
  var humOsc = null, humGain = null;
  ER.updateEngineHum = function (thrusting) {
    if (!ER.soundOn) {
      if (humGain) humGain.gain.value = 0;
      return;
    }
    var ctx = ER.ensureAudio();
    if (!ctx) return;
    try {
      if (!humOsc) {
        humOsc = ctx.createOscillator();
        humGain = ctx.createGain();
        humOsc.type = "sawtooth";
        humOsc.frequency.value = 52;
        humGain.gain.value = 0;
        humOsc.connect(humGain);
        humGain.connect(ctx.destination);
        humOsc.start();
      }
      if (ctx.state === "suspended") ctx.resume();
      var target = thrusting ? 0.028 : 0;
      humGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      humOsc.frequency.setTargetAtTime(thrusting ? 68 : 52, ctx.currentTime, 0.1);
    } catch (e) { /* decoration only. */ }
  };
})();
