/* main.js — game state, the main loop, input wiring, and mission flow.
   Owns the clock: live play advances in real time; a ?shot= scene freezes
   it so every screenshot renders the same frame. */
(function () {
  "use strict";

  var ER = window.ER;
  var W = 1280, H = 720;

  /* Read ?shot=cover&seed=1 from the URL. */
  function readShotParams() {
    try {
      var q = new URLSearchParams(window.location.search);
      var shot = q.get("shot");
      var seed = parseInt(q.get("seed") || "1", 10);
      if (!shot) return null;
      return { shot: shot, seed: isNaN(seed) ? 1 : seed };
    } catch (e) {
      return null;
    }
  }

  /* A fresh mission: ship at the Gate, empty cargo, full clock. */
  ER.newGame = function () {
    var game = {
      phase: "playing", /* playing | paused | complete | failed */
      time: 0,
      seed: 1,
      shot: null,
      sky: ER.buildSky(1),
      ship: ER.createShip(),
      cam: { x: 0, y: 0 },
      resources: { he3: 0, ice: 0, xeno: 0, relic: 0 },
      credits: 0,
      contracts: ER.CONTRACTS.map(function (c) {
        return { id: c.id, title: c.title, res: c.res, amt: c.amt,
          text: c.text, reward: c.reward, done: false };
      }),
      worldsSurveyed: 0,
      discoveries: 0,
      score: 0,
      timeBonus: 0,
      failReason: "",
      log: [],
      toast: null,
      scanPulse: null,
      lastScanAt: -99,
      lastPulseAt: -99,
      lastHitAt: -99,
      stormWarned: false,
      inIonStorm: false,
      logFlash: 0
    };
    /* Reset the world flags a previous run may have set. */
    var i, j;
    for (i = 0; i < ER.PLANETS.length; i++) {
      ER.PLANETS[i].surveyed = false;
      for (j = 0; j < ER.PLANETS[i].sites.length; j++) {
        ER.PLANETS[i].sites[j].revealed = false;
        ER.PLANETS[i].sites[j].surveyed = false;
      }
    }
    ER.addLog(game, "BRIEF", "Survey 6 worlds, then dock at Halcyon Gate.");
    ER.addLog(game, "BRIEF", "Press E to scan. Fuel burns while thrusting.");
    game.cam = ER.cameraFor(game.ship);
    return game;
  };

  var game = ER.newGame();
  var shotParams = readShotParams();
  if (shotParams) {
    ER.setupShot(game, shotParams.shot, shotParams.seed);
  }
  ER.game = game;

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");

  /* Keyboard. */
  window.addEventListener("keydown", function (ev) {
    ER.keysDown[ev.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].indexOf(ev.code) >= 0) {
      ev.preventDefault();
    }
    if (ev.code === "KeyE" || ev.code === "Space") {
      if (game.phase === "playing") ER.fireScan(game);
    }
    if (ev.code === "KeyQ") {
      if (game.phase === "playing") ER.fireDeepPulse(game);
    }
    if (ev.code === "KeyF") {
      if (game.phase === "playing") {
        if (ER.canDock(game)) {
          ER.dockAtGate(game);
        } else if (ER.surveyNearest(game)) {
        } else if (ER.surveyAnomaly(game)) {
        } else if (ER.mineNearest(game)) {
        } else if (ER.lootNearest(game)) {
        } else {
          ER.addLog(game, "SCAN", "Nothing here — scan (E) to reveal sites.");
        }
      }
    }
    if (ev.code === "KeyM") {
      ER.soundOn = !ER.soundOn;
      ER.addLog(game, "SYS", "Sound " + (ER.soundOn ? "on." : "off."));
    }
    if (ev.code === "KeyP") {
      if (game.phase === "playing") game.phase = "paused";
      else if (game.phase === "paused") game.phase = "playing";
    }
    if (ev.code === "KeyR") {
      restart();
    }
    ER.ensureAudio();
  });
  window.addEventListener("keyup", function (ev) {
    ER.keysDown[ev.code] = false;
  });

  /* Mouse: click sets a waypoint the ship steers toward. */
  canvas.addEventListener("mousedown", function (ev) {
    if (game.phase !== "playing") return;
    var rect = canvas.getBoundingClientRect();
    var sx = (ev.clientX - rect.left) * (W / rect.width);
    var sy = (ev.clientY - rect.top) * (H / rect.height);
    game.ship.waypoint = { x: game.cam.x + sx, y: game.cam.y + sy };
    ER.ensureAudio();
  });

  function restart() {
    var keepShot = game.shot;
    var keepSeed = game.seed;
    game = ER.newGame();
    ER.game = game;
    if (keepShot) ER.setupShot(game, keepShot, keepSeed);
  }

  /* One fixed step of the live simulation. */
  function step(dt) {
    game.time += dt;
    game.inIonStorm = false;
    if (game.scanPulse) {
      game.scanPulse.r += 420 * dt;
      if (game.scanPulse.r >= game.scanPulse.max) game.scanPulse = null;
    }
    if (game.toast && game.time >= game.toast.until) game.toast = null;
    if (game.logFlash > 0) game.logFlash = Math.max(0, game.logFlash - dt * 2);
    ER.updateShip(game.ship, dt, game.time, game);
    ER.checkAsteroids(game.ship, game.sky, game);
    ER.checkStar(game.ship, game);
    ER.refuelAtGate(game, dt);
    ER.deliverContracts(game);
    ER.fuelScoop(game, dt);
    ER.checkStormDeadline(game);
    ER.checkShipEnd(game);
    game.cam = ER.cameraFor(game.ship);
    ER.updateEngineHum(game.ship.thrusting);
  }

  var lastNow = null;
  function frame(now) {
    window.requestAnimationFrame(frame);
    if (game.shot) {
      /* Frozen scene: render the same frame forever. */
      ER.renderWorld(ctx, game);
      ER.renderHud(ctx, game);
      return;
    }
    if (lastNow === null) lastNow = now;
    var dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    if (game.phase === "playing") step(dt);
    if (game.phase === "paused") {
      ER.renderWorld(ctx, game);
      ER.renderHud(ctx, game);
      return;
    }
    ER.renderWorld(ctx, game);
    ER.renderHud(ctx, game);
  }

  window.requestAnimationFrame(frame);
})();
