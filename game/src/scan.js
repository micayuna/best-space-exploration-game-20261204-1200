/* scan.js — the survey scan, the discovery log, and surveying a site.
   Scan is the verb that turns the map from dots into places. */
(function () {
  "use strict";

  var ER = window.ER;

  ER.SCAN_RANGE = 520; /* sites inside this radius get revealed. */
  ER.SCAN_COOLDOWN = 2.5; /* seconds between scans. */
  ER.DEEP_PULSE_RANGE = 950; /* deep pulse reaches much further. */
  ER.DEEP_PULSE_COST = 8; /* fuel per deep pulse. */
  ER.DEEP_PULSE_COOLDOWN = 6; /* seconds between deep pulses. */
  ER.SURVEY_RANGE = 110; /* must be this close to a site to survey it. */
  ER.DOCK_RANGE = 120; /* must be this close to the Gate to dock. */

  /* The discovery log: timestamped entries, newest last, capped at 40. */
  ER.addLog = function (game, tag, text) {
    var stamp = ER.formatClock(Math.max(0, ER.MISSION_SECONDS - game.time));
    game.log.push({ t: stamp, tag: tag, text: text });
    if (game.log.length > 40) game.log.shift();
    game.logFlash = 1; /* HUD flashes the newest line briefly. */
  };

  /* Fire a scan pulse. Reveals every unrevealed site in range and pings
     the nearest world even when nothing is found. */
  ER.fireScan = function (game) {
    var ship = game.ship;
    if (game.time - game.lastScanAt < ER.SCAN_COOLDOWN) return false;
    game.lastScanAt = game.time;
    game.scanPulse = { x: ship.x, y: ship.y, r: 10, max: ER.SCAN_RANGE };
    ER.playSound("scan");
    var found = 0;
    var i, j, p, s, sp;
    for (i = 0; i < ER.PLANETS.length; i++) {
      p = ER.PLANETS[i];
      for (j = 0; j < p.sites.length; j++) {
        s = p.sites[j];
        if (s.revealed) continue;
        sp = ER.sitePos(p, s, game.time);
        if (ER.distance(ship.x, ship.y, sp.x, sp.y) <= ER.SCAN_RANGE) {
          s.revealed = true;
          found++;
          ER.addLog(game, "SCAN",
            p.name + " — " + s.name + " revealed (" + ER.RESOURCES[s.res].label + ").");
        }
      }
    }
    var ai, an;
    for (ai = 0; ai < ER.ANOMALIES.length; ai++) {
      an = ER.ANOMALIES[ai];
      if (!an.revealed && ER.distance(ship.x, ship.y, an.x, an.y) <= ER.SCAN_RANGE) {
        an.revealed = true;
        found++;
        ER.addLog(game, "SCAN", an.name + " anomaly detected — investigate it.");
      }
    }
    if (found === 0) {
      ER.addLog(game, "SCAN", "Scan clear — no new sites in range.");
    } else {
      game.score += found * 25;
    }
    return true;
  };

  /* Deep pulse (Q): the expensive choice. It reaches almost twice as
     far as a slow scan and answers at once, but it burns 8 fuel and
     needs 6 seconds to recharge. Slow scan (E) is free and patient;
     deep pulse is fast and hungry — pick by the clock, not by habit. */
  ER.fireDeepPulse = function (game) {
    var ship = game.ship;
    if (game.time - game.lastPulseAt < ER.DEEP_PULSE_COOLDOWN) return false;
    if (ship.fuel < ER.DEEP_PULSE_COST) {
      ER.addLog(game, "PULSE", "Deep pulse needs 8 fuel — tanks too low.");
      return false;
    }
    game.lastPulseAt = game.time;
    ship.fuel = Math.max(0, ship.fuel - ER.DEEP_PULSE_COST);
    game.scanPulse = { x: ship.x, y: ship.y, r: 10, max: ER.DEEP_PULSE_RANGE };
    ER.playSound("scan");
    var found = 0;
    var i, j, p, s, sp;
    for (i = 0; i < ER.PLANETS.length; i++) {
      p = ER.PLANETS[i];
      for (j = 0; j < p.sites.length; j++) {
        s = p.sites[j];
        if (s.revealed) continue;
        sp = ER.sitePos(p, s, game.time);
        if (ER.distance(ship.x, ship.y, sp.x, sp.y) <= ER.DEEP_PULSE_RANGE) {
          s.revealed = true;
          found++;
          ER.addLog(game, "PULSE",
            p.name + " — " + s.name + " revealed (" + ER.RESOURCES[s.res].label + ").");
        }
      }
    }
    var ai, an;
    for (ai = 0; ai < ER.ANOMALIES.length; ai++) {
      an = ER.ANOMALIES[ai];
      if (!an.revealed && ER.distance(ship.x, ship.y, an.x, an.y) <= ER.DEEP_PULSE_RANGE) {
        an.revealed = true;
        found++;
        ER.addLog(game, "PULSE", an.name + " anomaly detected — investigate it.");
      }
    }
    if (found === 0) {
      ER.addLog(game, "PULSE", "Deep pulse clear — nothing new in range.");
    } else {
      game.score += found * 25;
    }
    return true;
  };

  /* Deliver finished contracts at Halcyon Gate: the cargo leaves the
     hold, credits land, and the contract is stamped PAID. */
  ER.deliverContracts = function (game) {
    var d = ER.distance(game.ship.x, game.ship.y, ER.STATION.x, ER.STATION.y);
    if (d >= 160) return;
    var i, c;
    for (i = 0; i < game.contracts.length; i++) {
      c = game.contracts[i];
      if (c.done) continue;
      if (game.resources[c.res] >= c.amt) {
        game.resources[c.res] -= c.amt;
        game.credits += c.reward;
        game.score += c.reward;
        c.done = true;
        ER.addLog(game, "CONTRACT",
          c.title + " delivered: +" + c.reward + " CR. Paid in full.");
        game.toast = {
          text: "CONTRACT PAID — " + c.title,
          sub: "+" + c.reward + " CR  ·  " + game.credits + " CR banked",
          until: game.time + 3.2
        };
        ER.playSound("discovery");
      }
    }
  };

  /* The nearest revealed, unsurveyed site inside survey range, if any. */
  ER.nearestSurveyableSite = function (game) {
    var best = null, bestD = ER.SURVEY_RANGE;
    var i, j, p, s, sp, d;
    for (i = 0; i < ER.PLANETS.length; i++) {
      p = ER.PLANETS[i];
      for (j = 0; j < p.sites.length; j++) {
        s = p.sites[j];
        if (!s.revealed || s.surveyed) continue;
        sp = ER.sitePos(p, s, game.time);
        d = ER.distance(game.ship.x, game.ship.y, sp.x, sp.y);
        if (d < bestD) {
          bestD = d;
          best = { planet: p, site: s, pos: sp, dist: d };
        }
      }
    }
    return best;
  };

  /* Nearest revealed anomaly in investigate range, if any. */
  ER.nearestAnomaly = function (game) {
    var best = null, bestD = ER.SURVEY_RANGE;
    var i, an, d;
    for (i = 0; i < ER.ANOMALIES.length; i++) {
      an = ER.ANOMALIES[i];
      if (!an.revealed || an.surveyed) continue;
      d = ER.distance(game.ship.x, game.ship.y, an.x, an.y);
      if (d < bestD) { bestD = d; best = an; }
    }
    return best;
  };

  /* Nearest unmined ore rock in mining range, if any. */
  ER.nearestOre = function (game) {
    var best = null, bestD = 95;
    var i, r, d;
    for (i = 0; i < game.sky.rocks.length; i++) {
      r = game.sky.rocks[i];
      if (!r.ore || r.mined) continue;
      d = ER.distance(game.ship.x, game.ship.y, r.x, r.y);
      if (d < bestD) { bestD = d; best = r; }
    }
    return best;
  };

  /* Nearest unlooted derelict in salvage range, if any. */
  ER.nearestDerelict = function (game) {
    var best = null, bestD = 130;
    var i, d, dd;
    for (i = 0; i < ER.DERELICTS.length; i++) {
      d = ER.DERELICTS[i];
      if (d.looted) continue;
      dd = ER.distance(game.ship.x, game.ship.y, d.x, d.y);
      if (dd < bestD) { bestD = dd; best = d; }
    }
    return best;
  };

  /* Is the ship close enough to Sable to scoop fuel? */
  ER.inScoopRange = function (game) {
    var p = ER.PLANETS[4];
    var pos = ER.planetPos(p, game.time);
    return ER.distance(game.ship.x, game.ship.y, pos.x, pos.y) < p.size + 150;
  };

  /* Survey the nearest site in range. Awards its resource, marks its
     world surveyed, and writes the discovery into the log. */
  ER.surveyNearest = function (game) {
    var hit = ER.nearestSurveyableSite(game);
    if (!hit) return false;
    var s = hit.site, p = hit.planet;
    s.surveyed = true;
    var res = ER.RESOURCES[s.res];
    game.resources[s.res] += s.amt;
    game.discoveries++;
    game.score += 150 + s.amt * res.value;
    var firstForWorld = !p.surveyed;
    if (firstForWorld) {
      p.surveyed = true;
      game.worldsSurveyed++;
      game.score += 200;
    }
    ER.addLog(game, "FIND",
      (s.story || s.name) + " (" + p.name + "): +" + s.amt + " " + res.label +
      (firstForWorld ? " [WORLD " + game.worldsSurveyed + "/6]" : ""));
    ER.addLog(game, "NOTE", s.note);
    game.toast = {
      text: "DISCOVERY LOGGED — " + s.name.toUpperCase(),
      sub: "+" + s.amt + " " + res.label + "  ·  " + p.name +
        (firstForWorld ? " surveyed " + game.worldsSurveyed + "/6" : ""),
      until: game.time + 3.2
    };
    ER.playSound("discovery");
    return true;
  };

  /* Investigate a revealed anomaly up close. Awards its resource and
     writes its story into the log. */
  ER.surveyAnomaly = function (game) {
    var an = ER.nearestAnomaly(game);
    if (!an) return false;
    an.surveyed = true;
    var res = ER.RESOURCES[an.res];
    game.resources[an.res] += an.amt;
    game.discoveries++;
    game.score += 150 + an.amt * res.value;
    ER.addLog(game, "FIND",
      "ANOMALY — " + an.name + ": +" + an.amt + " " + res.label +
      ". " + an.note);
    ER.addLog(game, "NOTE", an.note);
    game.toast = {
      text: "ANOMALY LOGGED — " + an.name,
      sub: "+" + an.amt + " " + res.label,
      until: game.time + 3.2
    };
    ER.playSound("discovery");
    return true;
  };

  /* Mine a golden ore rock: +8 He-3, once per rock. */
  ER.mineNearest = function (game) {
    var r = ER.nearestOre(game);
    if (!r) return false;
    r.mined = true;
    game.resources.he3 += 8;
    game.score += 80;
    ER.addLog(game, "MINED", "Ore rock: +8 He-3.");
    game.toast = { text: "ORE MINED — +8 He-3", sub: "He-3 to cargo", until: game.time + 2.4 };
    ER.playSound("discovery");
    return true;
  };

  /* Salvage a derelict wreck: take its cargo, once per wreck. */
  ER.lootNearest = function (game) {
    var d = ER.nearestDerelict(game);
    if (!d) return false;
    d.looted = true;
    var res = ER.RESOURCES[d.res];
    game.resources[d.res] += d.amt;
    game.score += 120;
    ER.addLog(game, "FIND", "SALVAGE — " + d.name + ": +" + d.amt + " " + res.label + ".");
    ER.addLog(game, "NOTE", d.note);
    game.toast = {
      text: "SALVAGE — " + d.name,
      sub: "+" + d.amt + " " + res.label,
      until: game.time + 3.2
    };
    ER.playSound("discovery");
    return true;
  };

  /* Fuel scoop: skimming Sable's atmosphere refills the tanks. */
  ER.fuelScoop = function (game, dt) {
    if (!ER.inScoopRange(game)) return;
    var before = game.ship.fuel;
    game.ship.fuel = Math.min(100, game.ship.fuel + 7 * dt);
    if (before < 99 && game.ship.fuel >= 99) {
      ER.addLog(game, "SCOOP", "Tanks full — fuel scooped at Sable.");
    } else if (before < 50 && game.time - (game.lastScoopAt || -99) > 20) {
      game.lastScoopAt = game.time;
      ER.addLog(game, "SCOOP", "Skimming Sable — fuel rising.");
    }
  };

  /* Can the ship dock at Halcyon Gate right now? Only once the survey
     is complete — the Gate wants all six worlds first. */
  ER.canDock = function (game) {
    return game.worldsSurveyed >= 6 &&
      ER.distance(game.ship.x, game.ship.y, ER.STATION.x, ER.STATION.y) < ER.DOCK_RANGE;
  };

  /* Docking ends the mission: score breakdown, time bonus, complete. */
  ER.dockAtGate = function (game) {
    if (!ER.canDock(game)) return false;
    game.phase = "complete";
    var timeLeft = Math.max(0, ER.MISSION_SECONDS - game.time);
    game.timeBonus = Math.round(timeLeft) * 2;
    game.score += game.timeBonus;
    ER.addLog(game, "DONE", "Docked at Halcyon Gate — survey complete.");
    ER.playSound("complete");
    return true;
  };

  /* Running out the clock ends the mission the other way. */
  ER.checkStormDeadline = function (game) {
    if (game.phase !== "playing") return;
    var left = ER.MISSION_SECONDS - game.time;
    if (left <= 0) {
      game.phase = "failed";
      ER.addLog(game, "STORM", "Solar storm arrived — survey incomplete.");
      ER.playSound("fail");
    } else if (left <= ER.STORM_WARN_AT && !game.stormWarned) {
      game.stormWarned = true;
      ER.addLog(game, "STORM", "WARNING: storm in " +
        ER.formatClock(left) + " — finish and dock!");
      ER.playSound("warn");
    }
  };

  /* Fuel at zero strands the ship; hull at zero ends it. */
  ER.checkShipEnd = function (game) {
    if (game.phase !== "playing") return;
    var ship = game.ship;
    if (ship.hull <= 0) {
      game.phase = "failed";
      game.failReason = "MSV Lumen broke apart. The survey is lost.";
      ER.addLog(game, "LOST", "Hull failure — MSV Lumen lost.");
      ER.playSound("fail");
    } else if (ship.fuel <= 0 &&
      Math.abs(ship.vx) < 12 && Math.abs(ship.vy) < 12) {
      game.phase = "failed";
      game.failReason = "Out of fuel, adrift in the dark. The survey is lost.";
      ER.addLog(game, "LOST", "Fuel exhausted — adrift.");
      ER.playSound("fail");
    }
  };

  /* Service at the Gate: the station shares its tanks and its repair
     bay — fuel and hull both recover while parked close. */
  ER.refuelAtGate = function (game, dt) {
    var d = ER.distance(game.ship.x, game.ship.y, ER.STATION.x, ER.STATION.y);
    if (d < 160) {
      var needy = game.ship.fuel < 99 || game.ship.hull < 99;
      game.ship.fuel = Math.min(100, game.ship.fuel + 9 * dt);
      game.ship.hull = Math.min(100, game.ship.hull + 6 * dt);
      if (needy && !game.inServiceRange) {
        ER.addLog(game, "GATE", "Halcyon Gate servicing: fuel + hull.");
      }
      game.inServiceRange = true;
    } else {
      game.inServiceRange = false;
    }
  };
})();
