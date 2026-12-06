/* shots.js — deterministic screenshot scenes. Each shot builds one fixed
   game state (ship position, log, HUD numbers, mission time) from a seed,
   so ?shot=<name>&seed=1 always renders the same frame. No clock, no
   Math.random, no animation time moves while a shot is showing. */
(function () {
  "use strict";

  var ER = window.ER;

  /* A log entry with a fixed mission-clock stamp, not "now". */
  function logAt(game, stamp, tag, text) {
    game.log.push({ t: stamp, tag: tag, text: text });
  }

  function markWorld(game, planetId, surveyed) {
    var p = null, i;
    for (i = 0; i < ER.PLANETS.length; i++) {
      if (ER.PLANETS[i].id === planetId) p = ER.PLANETS[i];
    }
    if (!p) return;
    p.surveyed = surveyed;
    return p;
  }

  function revealSite(planetId, siteName, surveyed) {
    var i, j, p, s;
    for (i = 0; i < ER.PLANETS.length; i++) {
      p = ER.PLANETS[i];
      if (p.id !== planetId) continue;
      for (j = 0; j < p.sites.length; j++) {
        s = p.sites[j];
        if (s.name === siteName) {
          s.revealed = true;
          s.surveyed = !!surveyed;
        }
      }
    }
  }

  function revealAnomaly(name, surveyed) {
    var i, an;
    for (i = 0; i < ER.ANOMALIES.length; i++) {
      an = ER.ANOMALIES[i];
      if (an.name === name) {
        an.revealed = true;
        an.surveyed = !!surveyed;
      }
    }
  }

  function placeShipNear(game, planetId, dx, dy, heading) {
    var p = null, i;
    for (i = 0; i < ER.PLANETS.length; i++) {
      if (ER.PLANETS[i].id === planetId) p = ER.PLANETS[i];
    }
    var pos = ER.planetPos(p, game.time);
    game.ship.x = pos.x + dx;
    game.ship.y = pos.y + dy;
    game.ship.vx = 42;
    game.ship.vy = -18;
    game.ship.heading = heading;
  }

  /* Cover: mid-mission, three worlds done, ship thrusting past ringed
     Sable with a scan ring out and a full discovery log. */
  function shotCover(game) {
    game.time = 254; /* T-07:46 on the mission clock. */
    markWorld(game, "cinder", true);
    markWorld(game, "veyl", true);
    markWorld(game, "thessa", true);
    revealSite("cinder", "Ashen Flats", true);
    revealSite("cinder", "Magma Vent", true);
    revealSite("veyl", "Glass Dunes", true);
    revealSite("thessa", "Coral Shelf", true);
    revealSite("sable", "Ring Shards", false);
    revealSite("sable", "Storm Eye", false);
    game.worldsSurveyed = 3;
    game.discoveries = 4;
    game.resources = { he3: 32, ice: 28, xeno: 6, relic: 1 };
    game.score = 3 * 200 + 4 * 150 + 32 * 10 + 28 * 8 + 6 * 25 + 1 * 40 + 4 * 25;
    game.ship.fuel = 61;
    game.ship.hull = 88;
    placeShipNear(game, "sable", -260, 120, 0.45);
    game.ship.thrusting = true;
    game.ship.trail = [
      { x: game.ship.x - 34, y: game.ship.y + 14, vx: 0, vy: 0, life: 0.4, max: 0.45 },
      { x: game.ship.x - 52, y: game.ship.y + 20, vx: 0, vy: 0, life: 0.3, max: 0.45 },
      { x: game.ship.x - 70, y: game.ship.y + 26, vx: 0, vy: 0, life: 0.18, max: 0.45 }
    ];
    game.scanPulse = { x: game.ship.x, y: game.ship.y, r: 260, max: ER.SCAN_RANGE };
    revealAnomaly("WHISPER SIGNAL", false);
    logAt(game, "11:58", "SCAN", "CINDER — Ashen Flats revealed (He-3).");
    logAt(game, "11:41", "FIND", "The Furnace Hymn (CINDER): +14 He-3");
    logAt(game, "11:41", "NOTE", "Basalt glass, still warm from the first fire.");
    logAt(game, "10:52", "FIND", "The Green Glass Road (VEYL): +12 H2O ICE");
    logAt(game, "10:52", "NOTE", "Dunes of fused sand, green as bottle glass.");
    logAt(game, "09:20", "FIND", "The Dusk Garden (THESSA): +16 H2O ICE");
    logAt(game, "09:20", "NOTE", "Coral the colour of dusk. Something gardens.");
    logAt(game, "07:50", "CONTRACT", "HE-3 RUN 32/40 — deliver at Halcyon Gate.");
    logAt(game, "07:46", "SCAN", "SABLE — Ring Shards revealed (He-3).");
    logAt(game, "07:46", "SCAN", "WHISPER SIGNAL anomaly detected.");
    logAt(game, "07:44", "HULL", "Asteroid strike — hull 88%.");
    game.cam = ER.cameraFor(game.ship);
  }

  /* Sector map: the whole Ember system on one chart — all six worlds
     with their story names, orbits, wrecks and anomalies at once. */
  function shotSurvey(game) {
    game.time = 150; /* T-09:30. */
    game.sectorMap = true;
    markWorld(game, "cinder", true);
    revealSite("cinder", "Ashen Flats", true);
    revealSite("thessa", "Coral Shelf", false);
    revealSite("thessa", "Sunken Archive", false);
    game.worldsSurveyed = 1;
    game.discoveries = 1;
    game.resources = { he3: 14, ice: 0, xeno: 0, relic: 0 };
    game.score = 200 + 150 + 14 * 10 + 25;
    game.ship.fuel = 82;
    game.ship.hull = 96;
    game.ship.x = ER.STATION.x + 70;
    game.ship.y = ER.STATION.y + 55;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.heading = -0.6;
    revealAnomaly("GRAVITY LENS", false);
    logAt(game, "11:41", "FIND", "The Furnace Hymn (CINDER): +14 He-3");
    logAt(game, "11:41", "NOTE", "Basalt glass, still warm from the first fire.");
    logAt(game, "09:44", "SCAN", "THESSA — Coral Shelf revealed (H2O ICE).");
    logAt(game, "09:30", "SCAN", "THESSA — Sunken Archive revealed (RELIC).");
    logAt(game, "09:28", "MAP", "Sector map open — 6 worlds charted.");
    game.cam = ER.cameraFor(game.ship);
  }

  /* Discovery: the Sunken Archive just surveyed — green toast, relic in
     the cargo, log showing the find. */
  function shotDiscovery(game) {
    game.time = 300; /* T-07:00. */
    markWorld(game, "cinder", true);
    markWorld(game, "thessa", true);
    revealSite("cinder", "Ashen Flats", true);
    revealSite("thessa", "Coral Shelf", true);
    revealSite("thessa", "Sunken Archive", true);
    revealSite("thessa", "Kelp Gyre", false);
    game.worldsSurveyed = 2;
    game.discoveries = 3;
    game.resources = { he3: 14, ice: 16, xeno: 0, relic: 1 };
    game.score = 2 * 200 + 3 * 150 + 14 * 10 + 16 * 8 + 1 * 40 + 3 * 25;
    game.ship.fuel = 74;
    game.ship.hull = 96;
    var p = ER.PLANETS[2];
    var site = p.sites[1];
    var spos = ER.sitePos(p, site, game.time);
    game.ship.x = spos.x - 48;
    game.ship.y = spos.y - 30;
    game.ship.vx = 10;
    game.ship.vy = 8;
    game.ship.heading = -0.9;
    game.toast = {
      text: "DISCOVERY LOGGED — THE LIBRARY OF LIGHT",
      sub: "+1 RELIC  ·  THESSA surveyed 2/6",
      until: game.time + 2.4
    };
    revealAnomaly("DEAD RELAY", false);
    logAt(game, "09:20", "FIND", "The Dusk Garden (THESSA): +16 H2O ICE");
    logAt(game, "07:02", "FIND", "The Library of Light (THESSA): +1 RELIC");
    logAt(game, "07:02", "NOTE", "A vault under the waves. The light is still on.");
    logAt(game, "07:00", "SCAN", "THESSA — Kelp Gyre revealed (XENO).");
    logAt(game, "07:00", "SCAN", "DEAD RELAY anomaly detected.");
    game.cam = ER.cameraFor(game.ship);
  }

  /* Complete: docked at Halcyon Gate, all six worlds surveyed, the
     debrief panel with the full score breakdown. */
  function shotComplete(game) {
    game.time = 512; /* T-03:28 left when docking. */
    game.phase = "complete";
    var i, j;
    for (i = 0; i < ER.PLANETS.length; i++) {
      ER.PLANETS[i].surveyed = true;
      for (j = 0; j < ER.PLANETS[i].sites.length; j++) {
        ER.PLANETS[i].sites[j].revealed = true;
      }
    }
    revealSite("nyx", "Dark Monolith", true);
    revealSite("sable", "Shepherd Moon", true);
    game.worldsSurveyed = 6;
    game.discoveries = 8;
    game.resources = { he3: 52, ice: 56, xeno: 20, relic: 4 };
    game.credits = 210;
    game.contracts[0].done = true;
    game.contracts[1].done = true;
    game.timeBonus = 416;
    game.score = 6 * 200 + 8 * 150 + 52 * 10 + 56 * 8 + 20 * 25 + 4 * 40 + 416;
    game.ship.fuel = 34;
    game.ship.hull = 81;
    game.ship.x = ER.STATION.x + 70;
    game.ship.y = ER.STATION.y + 55;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.heading = -0.6;
    logAt(game, "04:12", "FIND", "The Warm Stone (NYX): +2 RELIC");
    logAt(game, "03:40", "SCAN", "Survey complete — return to Halcyon Gate.");
    logAt(game, "03:36", "CONTRACT", "HE-3 RUN delivered: +120 CR. Paid in full.");
    logAt(game, "03:28", "DONE", "Docked at Halcyon Gate — survey complete.");
    game.cam = ER.cameraFor(game.ship);
  }

  var SHOTS = {
    cover: shotCover,
    survey: shotSurvey,
    discovery: shotDiscovery,
    complete: shotComplete
  };

  /* Build the fixed state for one shot name. Unknown names fall back to
     the cover so a bad query never shows an empty frame. */
  ER.setupShot = function (game, name, seed) {
    game.shot = name in SHOTS ? name : "cover";
    game.seed = seed || 1;
    game.sky = ER.buildSky(game.seed);
    SHOTS[game.shot](game);
  };
})();
