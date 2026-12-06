/* hud.js — the survey HUD: top bar (fuel, hull, resources, clock,
   objective), the discovery log, the star-chart minimap, prompts,
   banners, and the mission-complete / mission-failed screens. */
(function () {
  "use strict";

  var ER = window.ER;
  var W = 1280, H = 720;

  function bar(ctx, x, y, w, h, frac, fill, label, text) {
    ctx.fillStyle = "rgba(4,8,18,0.72)";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * ER.clamp(frac, 0, 1)), h - 2);
    ctx.strokeStyle = "rgba(160,190,240,0.55)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.font = "bold 11px 'Courier New', monospace";
    ctx.textAlign = "left";
    ctx.fillStyle = "#e8efff";
    ctx.fillText(label, x + 6, y + h / 2 + 4);
    ctx.textAlign = "right";
    ctx.fillText(text, x + w - 6, y + h / 2 + 4);
  }

  ER.renderHud = function (ctx, game) {
    var ship = game.ship;
    var left = ER.MISSION_SECONDS - game.time;
    var i;

    /* Top bar. */
    ctx.fillStyle = "rgba(4,8,18,0.78)";
    ctx.fillRect(0, 0, W, 62);
    ctx.fillStyle = "rgba(125,255,224,0.35)";
    ctx.fillRect(0, 62, W, 1);

    /* Fuel + hull, left. */
    var fuelCol = ship.fuel > 30 ? "#ffb454" : "#ff5d5d";
    bar(ctx, 12, 10, 210, 18, ship.fuel / 100, fuelCol, "FUEL", Math.round(ship.fuel) + "%");
    var hullCol = ship.hull > 30 ? "#7dffa8" : "#ff5d5d";
    bar(ctx, 12, 34, 210, 18, ship.hull / 100, hullCol, "HULL", Math.round(ship.hull) + "%");

    /* Resources, centre-left, each with its number. */
    var resKeys = ["he3", "ice", "xeno", "relic"];
    var rx = 246;
    ctx.font = "bold 11px 'Courier New', monospace";
    ctx.textAlign = "left";
    ctx.fillStyle = "#8fa3c8";
    ctx.fillText("CARGO", rx, 22);
    for (i = 0; i < resKeys.length; i++) {
      var rk = resKeys[i];
      var meta = ER.RESOURCES[rk];
      var x = rx + i * 108;
      ctx.fillStyle = meta.color;
      ctx.fillRect(x, 30, 10, 10);
      ctx.fillStyle = "#e8efff";
      ctx.font = "bold 13px 'Courier New', monospace";
      ctx.fillText(meta.label + " " + game.resources[rk], x + 16, 40);
    }

    /* Objective tracker, centre-right. */
    var objX = 700;
    ctx.textAlign = "left";
    ctx.fillStyle = "#8fa3c8";
    ctx.font = "bold 11px 'Courier New', monospace";
    ctx.fillText("OBJECTIVE", objX, 22);
    ctx.fillStyle = game.worldsSurveyed >= 6 ? "#7dffa8" : "#ffd9a0";
    ctx.font = "bold 15px 'Courier New', monospace";
    var objText = game.worldsSurveyed >= 6
      ? "RETURN TO HALCYON GATE"
      : "SURVEYED " + game.worldsSurveyed + "/6 WORLDS";
    ctx.fillText(objText, objX, 42);
    /* World pips. */
    for (i = 0; i < 6; i++) {
      var px = objX + i * 20;
      ctx.fillStyle = ER.PLANETS[i].surveyed ? "#7dffa8" : "rgba(140,170,220,0.35)";
      ctx.beginPath();
      ctx.arc(px + 7, 53, 5, 0, 6.2832);
      ctx.fill();
    }

    /* Mission clock, right. */
    ctx.textAlign = "right";
    ctx.fillStyle = "#8fa3c8";
    ctx.font = "bold 11px 'Courier New', monospace";
    ctx.fillText(left <= ER.STORM_WARN_AT ? "SOLAR STORM IN" : "MISSION CLOCK", W - 14, 22);
    ctx.fillStyle = left <= ER.STORM_WARN_AT ? "#ff5d5d" : "#e8efff";
    ctx.font = "bold 22px 'Courier New', monospace";
    ctx.fillText("T-" + ER.formatClock(left), W - 14, 46);

    /* Contracts panel, left under the top bar: the Gate's paid jobs,
       with live cargo progress — the decision you can see. Hidden in
       sector-map mode so it never covers the map title. */
    if (game.phase === "playing" && game.contracts && !game.sectorMap) {
      var cpX = 12, cpY = 76, cpW = 300, cpH = 118;
      ctx.fillStyle = "rgba(4,8,18,0.72)";
      ctx.fillRect(cpX, cpY, cpW, cpH);
      ctx.strokeStyle = "rgba(125,255,224,0.35)";
      ctx.strokeRect(cpX + 0.5, cpY + 0.5, cpW, cpH);
      ctx.fillStyle = "#7dffe0";
      ctx.font = "bold 11px 'Courier New', monospace";
      ctx.textAlign = "left";
      ctx.fillText("CONTRACTS — HALCYON GATE", cpX + 10, cpY + 18);
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffd166";
      ctx.fillText("CR " + game.credits, cpX + cpW - 10, cpY + 18);
      var ci;
      for (ci = 0; ci < game.contracts.length; ci++) {
        var c = game.contracts[ci];
        var cy = cpY + 40 + ci * 26;
        var have = game.resources[c.res];
        var done = c.done || have >= c.amt;
        ctx.textAlign = "left";
        ctx.fillStyle = done ? "#7dffa8" : "#e8efff";
        ctx.font = "bold 11px 'Courier New', monospace";
        ctx.fillText((done ? "✓ " : "") + c.title + "  " + Math.min(have, c.amt) + "/" + c.amt, cpX + 10, cy);
        ctx.textAlign = "right";
        ctx.fillStyle = "#ffd166";
        ctx.fillText("+" + c.reward + " CR", cpX + cpW - 10, cy);
        ctx.fillStyle = "#8fa3c8";
        ctx.font = "10px 'Courier New', monospace";
        ctx.textAlign = "left";
        ctx.fillText(c.done ? "PAID IN FULL" : c.text, cpX + 10, cy + 12);
      }
    }

    /* Storm warning banner under the top bar. */
    if (game.phase === "playing" && left <= ER.STORM_WARN_AT) {
      var blink = (game.time % 1) < 0.6;
      if (blink) {
        ctx.fillStyle = "rgba(255,60,60,0.85)";
        ctx.fillRect(430, 70, 420, 26);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 13px 'Courier New', monospace";
        ctx.textAlign = "center";
        ctx.fillText("!! SOLAR STORM IN " + ER.formatClock(left) + " — DOCK AT THE GATE !!", 640, 88);
      }
    }

    /* Discovery toast (big, centre). */
    if (game.toast && game.time < game.toast.until && game.phase === "playing") {
      var a = Math.min(1, (game.toast.until - game.time) / 0.8);
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(4,12,24,0.85)";
      ctx.fillRect(340, 108, 600, 64);
      ctx.strokeStyle = "#7dffa8";
      ctx.lineWidth = 2;
      ctx.strokeRect(340.5, 108.5, 600, 64);
      ctx.fillStyle = "#7dffa8";
      ctx.font = "bold 17px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.fillText(game.toast.text, 640, 134);
      ctx.fillStyle = "#dfe9ff";
      ctx.font = "12px 'Courier New', monospace";
      ctx.fillText(game.toast.sub, 640, 156);
      ctx.globalAlpha = 1;
    }

    /* Discovery log, bottom-left. */
    var logX = 12, logY = H - 26 - 5 * 20 - 30;
    ctx.fillStyle = "rgba(4,8,18,0.72)";
    ctx.fillRect(logX, logY, 430, 5 * 20 + 30);
    ctx.strokeStyle = "rgba(110,231,255,0.35)";
    ctx.strokeRect(logX + 0.5, logY + 0.5, 430, 5 * 20 + 30);
    ctx.fillStyle = "#7dffe0";
    ctx.font = "bold 11px 'Courier New', monospace";
    ctx.textAlign = "left";
    ctx.fillText("DISCOVERY LOG", logX + 10, logY + 18);
    var entries = game.log.slice(-5);
    ctx.font = "11px 'Courier New', monospace";
    for (i = 0; i < entries.length; i++) {
      var e = entries[i];
      var ey = logY + 40 + i * 20;
      var tagCol = e.tag === "FIND" ? "#7dffa8" : e.tag === "STORM" || e.tag === "WARN" || e.tag === "LOST" ? "#ff8f8f" : "#6ee7ff";
      ctx.fillStyle = tagCol;
      ctx.fillText("[" + e.t + "] " + e.tag, logX + 10, ey);
      ctx.fillStyle = "#dfe9ff";
      var tw = ctx.measureText("[" + e.t + "] " + e.tag + "  ").width;
      var text = e.text;
      /* Word-boundary cut only: a long line is shortened at the last
         whole word that fits, then marked with an ellipsis — a log
         line must never end mid-word. (The shot log strings are kept
         short enough that this rarely fires.) */
      var maxW = 430 - 20 - tw;
      if (ctx.measureText(text).width > maxW) {
        var words = text.split(" ");
        var cut = "";
        var wi;
        for (wi = 0; wi < words.length; wi++) {
          var next = cut === "" ? words[wi] : cut + " " + words[wi];
          if (ctx.measureText(next + "…").width > maxW) break;
          cut = next;
        }
        if (cut === "") {
          cut = text;
          while (cut.length > 2 && ctx.measureText(cut + "…").width > maxW) {
            cut = cut.slice(0, -1);
          }
        }
        text = cut + "…";
      }
      ctx.fillText(text, logX + 10 + tw, ey);
    }
    if (entries.length === 0) {
      ctx.fillStyle = "#8fa3c8";
      ctx.fillText("No discoveries yet — press E to scan.", logX + 10, logY + 40);
    }

    /* Star-chart minimap, bottom-right. */
    var mapX = W - 220, mapY = H - 168, mapW = 208, mapH = 156;
    ctx.fillStyle = "rgba(4,8,18,0.72)";
    ctx.fillRect(mapX, mapY, mapW, mapH);
    ctx.strokeStyle = "rgba(110,231,255,0.35)";
    ctx.strokeRect(mapX + 0.5, mapY + 0.5, mapW, mapH);
    ctx.fillStyle = "#7dffe0";
    ctx.font = "bold 11px 'Courier New', monospace";
    ctx.textAlign = "left";
    ctx.fillText("STAR CHART — EMBER REACH", mapX + 8, mapY + 16);
    var scale = Math.min((mapW - 24) / (ER.WORLD_RADIUS * 2), (mapH - 34) / (ER.WORLD_RADIUS * 2));
    var cx = mapX + mapW / 2, cy = mapY + 22 + (mapH - 34) / 2;
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, 6.2832);
    ctx.fill();
    for (i = 0; i < ER.PLANETS.length; i++) {
      var p = ER.PLANETS[i];
      var pp = ER.planetPos(p, game.time);
      var mx = cx + pp.x * scale, my = cy + pp.y * scale;
      ctx.strokeStyle = "rgba(140,170,220,0.25)";
      ctx.beginPath();
      ctx.arc(cx, cy, p.orbit * scale, 0, 6.2832);
      ctx.stroke();
      ctx.fillStyle = p.surveyed ? "#7dffa8" : p.color;
      ctx.beginPath();
      ctx.arc(mx, my, p.surveyed ? 4 : 3, 0, 6.2832);
      ctx.fill();
    }
    /* Station + ship on the chart. */
    ctx.fillStyle = "#e8efff";
    ctx.fillRect(cx + ER.STATION.x * scale - 2, cy + ER.STATION.y * scale - 2, 4, 4);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx + ship.x * scale, cy + ship.y * scale, 3.5, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.arc(cx + ship.x * scale, cy + ship.y * scale, 6, 0, 6.2832);
    ctx.stroke();

    /* Context prompt, bottom-centre. */
    var prompt = ER.contextPrompt(game);
    if (prompt && game.phase === "playing") {
      ctx.font = "bold 14px 'Courier New', monospace";
      var pw = ctx.measureText(prompt).width + 28;
      ctx.fillStyle = "rgba(4,12,24,0.85)";
      ctx.fillRect((W - pw) / 2, H - 40, pw, 28);
      ctx.strokeStyle = "#ffb454";
      ctx.lineWidth = 1.5;
      ctx.strokeRect((W - pw) / 2 + 0.5, H - 40 + 0.5, pw, 28);
      ctx.fillStyle = "#ffd9a0";
      ctx.textAlign = "center";
      ctx.fillText(prompt, W / 2, H - 21);
    }

    /* Intro banner at mission start. */
    if (game.phase === "playing" && game.time < 6 && !game.shot) {
      ctx.globalAlpha = Math.min(1, (6 - game.time) / 1.5);
      ctx.fillStyle = "rgba(4,12,24,0.85)";
      ctx.fillRect(290, 200, 700, 96);
      ctx.strokeStyle = "#6ee7ff";
      ctx.lineWidth = 2;
      ctx.strokeRect(290.5, 200.5, 700, 96);
      ctx.fillStyle = "#ffb454";
      ctx.font = "bold 22px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.fillText("EMBER REACH", 640, 236);
      ctx.fillStyle = "#dfe9ff";
      ctx.font = "13px 'Courier New', monospace";
      ctx.fillText("Survey all six worlds, then dock at Halcyon Gate.", 640, 262);
      ctx.fillStyle = "#8fa3c8";
      ctx.font = "12px 'Courier New', monospace";
      ctx.fillText("WASD thrust · CLICK waypoint · E slow scan · Q deep pulse · F survey / dock", 640, 284);
      ctx.globalAlpha = 1;
    }

    /* Pause overlay. */
    if (game.phase === "paused") {
      ctx.fillStyle = "rgba(3,5,12,0.72)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#e8efff";
      ctx.font = "bold 30px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", 640, 350);
      ctx.font = "14px 'Courier New', monospace";
      ctx.fillStyle = "#8fa3c8";
      ctx.fillText("Press P to resume · R to restart", 640, 380);
    }

    if (game.phase === "complete") ER.renderComplete(ctx, game);
    if (game.phase === "failed") ER.renderFailed(ctx, game);
  };

  /* What the player should press right now, if anything. */
  ER.contextPrompt = function (game) {
    var ship = game.ship;
    if (game.worldsSurveyed >= 6) {
      var d = ER.distance(ship.x, ship.y, ER.STATION.x, ER.STATION.y);
      if (d < ER.DOCK_RANGE) return "[F] DOCK AT HALCYON GATE — COMPLETE THE SURVEY";
      return "SURVEY COMPLETE — FLY HOME TO HALCYON GATE";
    }
    var hit = ER.nearestSurveyableSite(game);
    if (hit) return "[F] SURVEY — " + hit.site.name.toUpperCase() + " (" + hit.planet.name + ")";
    var an = ER.nearestAnomaly(game);
    if (an) return "[F] INVESTIGATE — " + an.name + " (ANOMALY)";
    var ore = ER.nearestOre(game);
    if (ore) return "[F] MINE — ORE ROCK (+8 He-3)";
    var dl = ER.nearestDerelict(game);
    if (dl) return "[F] SALVAGE — " + dl.name;
    var sd = ER.distance(ship.x, ship.y, ER.STATION.x, ER.STATION.y);
    if (sd < 160 && (ship.fuel < 99 || ship.hull < 99)) return "HALCYON GATE — REFUEL + REPAIR";
    if (ER.inScoopRange(game)) return "FUEL SCOOP — SKIMMING SABLE";
    var revealed = 0, i, j;
    for (i = 0; i < ER.PLANETS.length; i++) {
      for (j = 0; j < ER.PLANETS[i].sites.length; j++) {
        if (ER.PLANETS[i].sites[j].revealed && !ER.PLANETS[i].sites[j].surveyed) revealed++;
      }
    }
    if (revealed > 0) return "FLY TO A REVEALED SITE — DIAMOND MARKER";
    return "[E] SLOW SCAN FREE · [Q] DEEP PULSE −8 FUEL — REVEAL FAR SITES";
  };

  /* Mission-complete debrief with the full score breakdown. */
  ER.renderComplete = function (ctx, game) {
    ctx.fillStyle = "rgba(3,6,14,0.82)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(4,14,26,0.95)";
    ctx.fillRect(330, 110, 620, 470);
    ctx.strokeStyle = "#7dffa8";
    ctx.lineWidth = 2;
    ctx.strokeRect(330.5, 110.5, 620, 470);
    ctx.textAlign = "center";
    ctx.fillStyle = "#7dffa8";
    ctx.font = "bold 30px 'Courier New', monospace";
    ctx.fillText("SURVEY COMPLETE", 640, 160);
    ctx.fillStyle = "#dfe9ff";
    ctx.font = "14px 'Courier New', monospace";
    ctx.fillText("MSV Lumen is home. The Ember Survey is filed.", 640, 188);
    var rows = [
      ["Worlds surveyed", game.worldsSurveyed + " / 6", "+" + (game.worldsSurveyed * 200)],
      ["Sites discovered", String(game.discoveries), "+" + (game.discoveries * 150)],
      ["Helium-3", String(game.resources.he3) + " units", "+" + (game.resources.he3 * 10)],
      ["Water ice", String(game.resources.ice) + " units", "+" + (game.resources.ice * 8)],
      ["Xenocrystal", String(game.resources.xeno) + " units", "+" + (game.resources.xeno * 25)],
      ["Relics", String(game.resources.relic), "+" + (game.resources.relic * 40)],
      ["Contracts paid", game.credits + " CR banked", "+" + game.credits],
      ["Time bonus", "T-" + ER.formatClock(Math.max(0, ER.MISSION_SECONDS - game.time)) + " left", "+" + game.timeBonus]
    ];
    ctx.font = "13px 'Courier New', monospace";
    var y = 224;
    var i;
    for (i = 0; i < rows.length; i++) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#8fa3c8";
      ctx.fillText(rows[i][0], 380, y);
      ctx.fillStyle = "#e8efff";
      ctx.fillText(rows[i][1], 580, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffd166";
      ctx.fillText(rows[i][2], 900, y);
      y += 26;
    }
    ctx.strokeStyle = "rgba(160,190,240,0.4)";
    ctx.beginPath();
    ctx.moveTo(380, y + 4);
    ctx.lineTo(900, y + 4);
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#e8efff";
    ctx.font = "bold 18px 'Courier New', monospace";
    ctx.fillText("FINAL SCORE", 380, y + 34);
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffd166";
    ctx.fillText(String(game.score), 900, y + 34);
    ctx.textAlign = "center";
    ctx.fillStyle = "#8fa3c8";
    ctx.font = "12px 'Courier New', monospace";
    ctx.fillText("Press R to fly the survey again.", 640, 548);
  };

  ER.renderFailed = function (ctx, game) {
    ctx.fillStyle = "rgba(10,3,6,0.82)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(20,6,10,0.95)";
    ctx.fillRect(330, 180, 620, 300);
    ctx.strokeStyle = "#ff5d5d";
    ctx.lineWidth = 2;
    ctx.strokeRect(330.5, 180.5, 620, 300);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff8f8f";
    ctx.font = "bold 30px 'Courier New', monospace";
    ctx.fillText("SURVEY FAILED", 640, 240);
    ctx.fillStyle = "#dfe9ff";
    ctx.font = "14px 'Courier New', monospace";
    ctx.fillText(game.failReason || "The storm arrived before the survey was done.", 640, 272);
    ctx.fillStyle = "#8fa3c8";
    ctx.font = "13px 'Courier New', monospace";
    ctx.fillText("Worlds surveyed: " + game.worldsSurveyed + " / 6   ·   Discoveries: " + game.discoveries, 640, 306);
    ctx.fillText("Score: " + game.score, 640, 330);
    ctx.fillStyle = "#ffd9a0";
    ctx.font = "bold 14px 'Courier New', monospace";
    ctx.fillText("Press R to try the survey again.", 640, 380);
    ctx.fillStyle = "#8fa3c8";
    ctx.font = "12px 'Courier New', monospace";
    var tip = game.ship.fuel <= 0
      ? "Tip: drift more — fuel only burns while you thrust."
      : game.ship.hull <= 0
        ? "Tip: give the asteroid belt a wide berth."
        : "Tip: survey the near worlds first, then push outward.";
    ctx.fillText(tip, 640, 430);
  };
})();
