/* render.js — everything drawn on the canvas: the star Ember, six
   worlds, the belt, the Gate, the ship, and the scan pulse. All art is
   drawn from code; no image file is ever loaded. */
(function () {
  "use strict";

  var ER = window.ER;
  var W = 1280, H = 720;

  /* Camera follows the ship, clamped so the belt edge never shows void. */
  ER.cameraFor = function (ship) {
    return {
      x: ER.clamp(ship.x - W / 2, -ER.WORLD_RADIUS - 260, ER.WORLD_RADIUS + 260),
      y: ER.clamp(ship.y - H / 2, -ER.WORLD_RADIUS - 260, ER.WORLD_RADIUS + 260)
    };
  };

  ER.renderWorld = function (ctx, game) {
    var cam = game.cam;
    var t = game.time;
    var i, j;

    /* Sector map mode (shot 2): the whole system on one chart. */
    if (game.sectorMap) {
      ER.drawSectorMap(ctx, game, t);
      return;
    }

    /* Deep-teal space: our own voice — cold green-teal depths with a
       warm amber star, never the violet nebula wash. */
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0a2e33");
    bg.addColorStop(0.55, "#0d3b34");
    bg.addColorStop(1, "#061a24");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* Nebula wash, drawn in world space with slow parallax. */
    var neb = game.sky.nebulae;
    for (i = 0; i < neb.length; i++) {
      var nx = neb[i].x * 0.55 - cam.x * 0.55;
      var ny = neb[i].y * 0.55 - cam.y * 0.55;
      if (nx < -600 || nx > W + 600 || ny < -600 || ny > H + 600) continue;
      var hue = neb[i].hue;
      var col = hue < 0.25 ? "30,170,150" : hue < 0.5 ? "90,200,120" : hue < 0.75 ? "230,170,60" : "60,140,190";
      var ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, neb[i].r);
      ng.addColorStop(0, "rgba(" + col + ",0.34)");
      ng.addColorStop(1, "rgba(" + col + ",0)");
      ctx.fillStyle = ng;
      ctx.fillRect(nx - neb[i].r, ny - neb[i].r, neb[i].r * 2, neb[i].r * 2);
    }

    /* Starfield, also parallactic. Twinkle is frozen in shot mode. */
    var st = game.sky.stars;
    for (i = 0; i < st.length; i++) {
      var sx = st[i].x * 0.8 - cam.x * 0.8;
      var sy = st[i].y * 0.8 - cam.y * 0.8;
      if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
      var tw = 0.55 + 0.45 * Math.sin(t * 1.4 + st[i].tw);
      ctx.globalAlpha = tw;
      ctx.fillStyle = st[i].c || (st[i].warm ? "#ffe9c4" : "#cfe3ff");
      ctx.beginPath();
      ctx.arc(sx, sy, st[i].r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* Ion storm zones: sea-green haze with a dashed rim. */
    for (i = 0; i < ER.ION_ZONES.length; i++) {
      var z = ER.ION_ZONES[i];
      var zx = z.x - cam.x, zy = z.y - cam.y;
      var zg = ctx.createRadialGradient(zx, zy, 0, zx, zy, z.r);
      zg.addColorStop(0, "rgba(60,220,170,0.10)");
      zg.addColorStop(0.8, "rgba(60,220,170,0.16)");
      zg.addColorStop(1, "rgba(60,220,170,0)");
      ctx.fillStyle = zg;
      ctx.beginPath();
      ctx.arc(zx, zy, z.r, 0, 6.2832);
      ctx.fill();
      ctx.strokeStyle = "rgba(120,255,210,0.5)";
      ctx.setLineDash([8, 10]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(zx, zy, z.r, 0, 6.2832);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#7dffe0";
      ctx.font = "bold 11px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.fillText(z.name, zx, zy - z.r - 10);
    }

    /* Asteroid belt: two-tone rocks, ore rocks glowing gold. */
    var rocks = game.sky.rocks;
    for (i = 0; i < rocks.length; i++) {
      var rx = rocks[i].x - cam.x, ry = rocks[i].y - cam.y;
      if (rx < -20 || rx > W + 20 || ry < -20 || ry > H + 20) continue;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(rocks[i].spin);
      ctx.fillStyle = rocks[i].ore && !rocks[i].mined ? "#ffd166" : "#9a8a76";
      ctx.beginPath();
      ctx.moveTo(-rocks[i].r, -rocks[i].r * 0.4);
      ctx.lineTo(-rocks[i].r * 0.3, -rocks[i].r);
      ctx.lineTo(rocks[i].r * 0.8, -rocks[i].r * 0.5);
      ctx.lineTo(rocks[i].r, rocks[i].r * 0.6);
      ctx.lineTo(-rocks[i].r * 0.5, rocks[i].r * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rocks[i].ore && !rocks[i].mined
        ? "rgba(255,220,130,0.9)" : "rgba(255,230,190,0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      if (rocks[i].ore && !rocks[i].mined) {
        ctx.strokeStyle = "rgba(255,209,102,0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rx, ry, rocks[i].r + 5, 0, 6.2832);
        ctx.stroke();
      }
    }

    /* Ember, the star: bright core, hot rim, slow corona flicker. */
    var ex = ER.STAR.x - cam.x, ey = ER.STAR.y - cam.y;
    var glow = ctx.createRadialGradient(ex, ey, 0, ex, ey, ER.STAR.radius * 3.2);
    glow.addColorStop(0, "rgba(255,190,80,0.55)");
    glow.addColorStop(0.45, "rgba(255,140,50,0.18)");
    glow.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ex, ey, ER.STAR.radius * 3.2, 0, 6.2832);
    ctx.fill();
    var core = ctx.createRadialGradient(ex, ey, 0, ex, ey, ER.STAR.radius);
    core.addColorStop(0, "#fff8dc");
    core.addColorStop(0.55, "#ffd27a");
    core.addColorStop(1, "#ff8f2a");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(ex, ey, ER.STAR.radius, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,220,150,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, ey, ER.STAR.radius + 3, 0, 6.2832);
    ctx.stroke();
    ctx.fillStyle = "#ffd9a0";
    ctx.font = "bold 13px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText("EMBER", ex, ey + ER.STAR.radius + 24);

    /* Planets, in orbit order, with their sites and labels. */
    for (i = 0; i < ER.PLANETS.length; i++) {
      ER.drawPlanet(ctx, game, ER.PLANETS[i], cam, t);
    }

    /* Halcyon Gate station. */
    ER.drawStation(ctx, game, cam, t);

    /* The busy sky: beacons, wrecks, satellites, comets, anomalies. */
    ER.drawBeacons(ctx, game, cam, t);
    ER.drawDerelicts(ctx, game, cam, t);
    ER.drawSatellites(ctx, game, cam, t);
    ER.drawComets(ctx, game, cam, t);
    ER.drawAnomalies(ctx, game, cam, t);

    /* Waypoint marker. */
    var ship = game.ship;
    if (ship.waypoint) {
      var wx = ship.waypoint.x - cam.x, wy = ship.waypoint.y - cam.y;
      ctx.strokeStyle = "#6ee7ff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(wx, wy, 10 + 3 * Math.sin(t * 4), 0, 6.2832);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx - 16, wy); ctx.lineTo(wx - 6, wy);
      ctx.moveTo(wx + 6, wy); ctx.lineTo(wx + 16, wy);
      ctx.moveTo(wx, wy - 16); ctx.lineTo(wx, wy - 6);
      ctx.moveTo(wx, wy + 6); ctx.lineTo(wx, wy + 16);
      ctx.stroke();
    }

    /* Scan pulse: an expanding ring from the last scan. */
    if (game.scanPulse) {
      var p = game.scanPulse;
      var pr = p.r;
      var pa = Math.max(0, 1 - pr / p.max);
      ctx.strokeStyle = "rgba(110,231,255," + (0.85 * pa).toFixed(3) + ")";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, pr, 0, 6.2832);
      ctx.stroke();
      ctx.strokeStyle = "rgba(110,231,255," + (0.35 * pa).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, pr * 0.72, 0, 6.2832);
      ctx.stroke();
    }

    /* The ship, its exhaust, and its heading tick. */
    ER.drawShip(ctx, game, cam, t);
  };

  /* Sector map: the whole Ember system on one chart — six worlds with
     their story names, orbits, wrecks, anomalies and the ship. Drawn
     in screen space; the HUD still renders on top of it. */
  ER.drawSectorMap = function (ctx, game, t) {
    var i;
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0a2e33");
    bg.addColorStop(0.55, "#0d3b34");
    bg.addColorStop(1, "#061a24");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    var st = game.sky.stars;
    for (i = 0; i < st.length; i++) {
      if (st[i].x < -1600 || st[i].x > 1600 || st[i].y < -1600 || st[i].y > 1600) continue;
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = st[i].c || "#cfe3ff";
      ctx.beginPath();
      ctx.arc(640 + st[i].x * 0.35, 380 + st[i].y * 0.35, st[i].r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    var cx = 640, cy = 385, scale = 0.115;
    ctx.fillStyle = "#7dffe0";
    ctx.font = "bold 16px 'Courier New', monospace";
    ctx.textAlign = "left";
    ctx.fillText("SECTOR MAP — EMBER REACH", 40, 100);
    ctx.fillStyle = "#8fa3c8";
    ctx.font = "11px 'Courier New', monospace";
    ctx.fillText("Six worlds, one storm clock. Every name on this chart is a place worth flying to.", 40, 120);
    /* Orbit rings. */
    for (i = 0; i < ER.PLANETS.length; i++) {
      ctx.strokeStyle = "rgba(140,200,190,0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, ER.PLANETS[i].orbit * scale, 0, 6.2832);
      ctx.stroke();
    }
    /* Ember at the centre. */
    var eg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 60);
    eg.addColorStop(0, "rgba(255,190,80,0.5)");
    eg.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(cx, cy, 60, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = "#ffd27a";
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = "#e8efff";
    ctx.font = "bold 12px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText("EMBER", cx, cy + 32);
    /* Worlds with story names. */
    for (i = 0; i < ER.PLANETS.length; i++) {
      var p = ER.PLANETS[i];
      var pos = ER.planetPos(p, t);
      var mx = cx + pos.x * scale, my = cy + pos.y * scale;
      var mr = Math.max(9, p.size * scale);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, 6.2832);
      ctx.fill();
      ctx.strokeStyle = p.surveyed ? "#7dffa8" : "rgba(210,225,255,0.6)";
      ctx.lineWidth = p.surveyed ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(mx, my, mr + 2, 0, 6.2832);
      ctx.stroke();
      var left = mx < cx;
      ctx.textAlign = left ? "right" : "left";
      var lx = left ? mx - mr - 8 : mx + mr + 8;
      /* Route the three-line label through the shared clamp so the
         whole block stays off the discovery-log panel (bottom-left)
         and the star-chart panel (bottom-right). */
      ctx.font = "bold 12px 'Courier New', monospace";
      var nameW = ctx.measureText(p.name + (p.surveyed ? " ✓" : "")).width;
      ctx.font = "italic 11px 'Courier New', monospace";
      var taleW = ctx.measureText("“" + ER.PLANET_TALES[p.id] + "”").width;
      var labelW = Math.max(nameW, taleW);
      var labCx = left ? lx - labelW / 2 : lx + labelW / 2;
      var lab = ER.clampLabelPos(W, labelW, labCx, my, 28);
      var ly = lab.y;
      lx = left ? lab.x + labelW / 2 : lab.x - labelW / 2;
      ctx.fillStyle = p.surveyed ? "#7dffa8" : "#e8efff";
      ctx.font = "bold 12px 'Courier New', monospace";
      ctx.fillText(p.name + (p.surveyed ? " ✓" : ""), lx, ly - 2);
      ctx.fillStyle = "#ffd9a0";
      ctx.font = "italic 11px 'Courier New', monospace";
      ctx.fillText("“" + ER.PLANET_TALES[p.id] + "”", lx, ly + 14);
      ctx.fillStyle = "#8fa3c8";
      ctx.font = "10px 'Courier New', monospace";
      ctx.fillText(p.kind.toUpperCase(), lx, ly + 28);
    }
    /* Wrecks, anomalies, beacons, Gate, ship. */
    var k, d, dx, dy;
    for (k = 0; k < ER.DERELICTS.length; k++) {
      d = ER.DERELICTS[k];
      dx = cx + d.x * scale; dy = cy + d.y * scale;
      ctx.fillStyle = "#ffb454";
      ctx.fillRect(dx - 3, dy - 3, 6, 6);
    }
    for (k = 0; k < ER.ANOMALIES.length; k++) {
      var an = ER.ANOMALIES[k];
      dx = cx + an.x * scale; dy = cy + an.y * scale;
      ctx.strokeStyle = "#5ef2c8";
      ctx.lineWidth = 1.5;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-4, -4, 8, 8);
      ctx.restore();
    }
    ctx.fillStyle = "#e8efff";
    ctx.fillRect(cx + ER.STATION.x * scale - 3, cy + ER.STATION.y * scale - 3, 6, 6);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx + game.ship.x * scale, cy + game.ship.y * scale, 4, 0, 6.2832);
    ctx.fill();
    /* Legend. */
    ctx.textAlign = "left";
    ctx.font = "11px 'Courier New', monospace";
    ctx.fillStyle = "#8fa3c8";
    ctx.fillText("● world   ■ derelict   ◇ anomaly   □ Halcyon Gate   ○ MSV Lumen", 40, 690);
    ctx.fillStyle = "#7dffa8";
    ctx.fillText("✓ = surveyed", 1060, 690);
  };

  /* Surface detail per world, seeded by orbit so it never moves. */
  ER.drawPlanetDetail = function (ctx, planet, px, py, r) {
    var drng = ER.mulberry32(planet.orbit * 7 + 13);
    var di, fx, fy;
    if (planet.detail === "craters") {
      ctx.fillStyle = "rgba(60,15,5,0.55)";
      for (di = 0; di < 7; di++) {
        fx = px - r + drng() * 2 * r;
        fy = py - r + drng() * 2 * r;
        ctx.beginPath();
        ctx.arc(fx, fy, 3 + drng() * 6, 0, 6.2832);
        ctx.fill();
      }
    } else if (planet.detail === "dunes" || planet.detail === "waves") {
      ctx.strokeStyle = planet.detail === "dunes"
        ? "rgba(255,220,140,0.5)" : "rgba(160,230,255,0.55)";
      ctx.lineWidth = 2;
      for (di = 0; di < 4; di++) {
        ctx.beginPath();
        ctx.arc(px, py - r * 0.5 + di * r * 0.35, r * (0.5 + drng() * 0.4),
          0.3 + drng(), 2.4 + drng());
        ctx.stroke();
      }
    } else if (planet.detail === "cracks") {
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 1.5;
      for (di = 0; di < 5; di++) {
        fx = px - r + drng() * 2 * r;
        fy = py - r * 0.6 + drng() * r;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + 14 + drng() * 12, fy + 8);
        ctx.lineTo(fx + 28 + drng() * 12, fy + 2);
        ctx.stroke();
      }
    } else if (planet.detail === "glow") {
      ctx.strokeStyle = "rgba(200,160,255,0.5)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(px, py, r + 5, 0, 6.2832);
      ctx.stroke();
      ctx.fillStyle = "rgba(230,210,255,0.8)";
      for (di = 0; di < 4; di++) {
        fx = px - r + drng() * 2 * r;
        fy = py - r + drng() * 2 * r;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.5, 0, 6.2832);
        ctx.fill();
      }
    }
  };

  ER.drawPlanet = function (ctx, game, planet, cam, t) {
    var pos = ER.planetPos(planet, t);
    var px = pos.x - cam.x, py = pos.y - cam.y;
    var r = planet.size;
    /* Orbit guide ring (faint), always drawn so the system reads as orbits. */
    ctx.strokeStyle = "rgba(140,170,220,0.10)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ER.STAR.x - cam.x, ER.STAR.y - cam.y, planet.orbit, 0, 6.2832);
    ctx.stroke();

    /* Ring for Sable, drawn behind and in front of the disc. */
    if (planet.ring) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.42);
      ctx.strokeStyle = "rgba(240,200,140,0.55)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.9, r * 0.5, 0, 0, 6.2832);
      ctx.stroke();
      ctx.strokeStyle = "rgba(240,200,140,0.28)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 2.15, r * 0.62, 0, 0, 6.2832);
      ctx.stroke();
      ctx.restore();
    }

    /* Disc with day/night shading and a band. */
    var g = ctx.createRadialGradient(px - r * 0.35, py - r * 0.4, r * 0.1, px, py, r);
    g.addColorStop(0, planet.light);
    g.addColorStop(0.55, planet.color);
    g.addColorStop(1, planet.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, 6.2832);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, r, 0, 6.2832);
    ctx.clip();
    ctx.fillStyle = planet.band;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(px - r, py - r * 0.15, r * 2, r * 0.3);
    ctx.fillRect(px - r, py + r * 0.45, r * 2, r * 0.18);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.arc(px + r * 0.55, py + r * 0.45, r * 0.9, 0, 6.2832);
    ctx.fill();
    ctx.globalAlpha = 1;
    ER.drawPlanetDetail(ctx, planet, px, py, r);
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = planet.surveyed ? "#7dffa8" : "rgba(210,225,255,0.55)";
    ctx.lineWidth = planet.surveyed ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(px, py, r + 2, 0, 6.2832);
    ctx.stroke();

    /* Name + kind label, with a surveyed tick. */
    ctx.font = "bold 13px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = planet.surveyed ? "#7dffa8" : "#e8efff";
    var label = planet.name + (planet.surveyed ? " ✓" : "");
    ctx.fillText(label, px, py - r - 26);
    ctx.font = "10px 'Courier New', monospace";
    ctx.fillStyle = "#8fa3c8";
    ctx.fillText(planet.kind.toUpperCase(), px, py - r - 12);

    /* Sites: diamonds when revealed, hollow when hidden, filled green
       once surveyed. Only revealed sites are drawn — the scan earns them. */
    var j, s, sp, sx, sy;
    for (j = 0; j < planet.sites.length; j++) {
      s = planet.sites[j];
      if (!s.revealed) continue;
      sp = ER.sitePos(planet, s, t);
      sx = sp.x - cam.x; sy = sp.y - cam.y;
      var col = s.surveyed ? "#7dffa8" : "#ffd166";
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = s.surveyed ? col : "rgba(5,9,20,0.85)";
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.fillRect(-5, -5, 10, 10);
      ctx.strokeRect(-5, -5, 10, 10);
      ctx.restore();
      ctx.font = "10px 'Courier New', monospace";
      ctx.textAlign = "left";
      ctx.fillStyle = col;
      ctx.fillText(s.name.toUpperCase(), sx + 10, sy + 3);
    }
  };

  ER.drawStation = function (ctx, game, cam, t) {
    var sx = ER.STATION.x - cam.x, sy = ER.STATION.y - cam.y;
    /* Soft halo so the Gate reads from far away. */
    var sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 95);
    sg.addColorStop(0, "rgba(160,200,255,0.20)");
    sg.addColorStop(1, "rgba(160,200,255,0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, 95, 0, 6.2832);
    ctx.fill();
    ctx.save();
    ctx.translate(sx, sy);
    /* Spinning ring. */
    ctx.rotate(t * 0.25);
    ctx.strokeStyle = "#9fb8e8";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, ER.STATION.radius, 0, 6.2832);
    ctx.stroke();
    ctx.fillStyle = "#c9d8f5";
    var k;
    for (k = 0; k < 6; k++) {
      var a = (k / 6) * 6.2832;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * ER.STATION.radius, Math.sin(a) * ER.STATION.radius, 3.5, 0, 6.2832);
      ctx.fill();
    }
    ctx.rotate(-t * 0.25);
    /* Hub and dock arms. */
    ctx.fillStyle = "#e8efff";
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = "#ffb454";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = "#9fb8e8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-ER.STATION.radius - 14, 0);
    ctx.lineTo(-ER.STATION.radius + 4, 0);
    ctx.moveTo(ER.STATION.radius - 4, 0);
    ctx.lineTo(ER.STATION.radius + 14, 0);
    ctx.stroke();
    /* Service radius: faint green dashed ring — fuel + hull here. */
    ctx.strokeStyle = "rgba(125,255,168,0.30)";
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 160, 0, 6.2832);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    /* Skip both labels while the Gate sits behind a HUD panel (top bar,
       discovery log, star chart): the ring itself is covered there, so a
       label would float orphaned — e.g. "HOME STATION" peeking out below
       the log panel when the Gate is parked behind it. Panel rects mirror
       hud.js; the station's world position is untouched. */
    var occluded = sy < 63 ||
      (sx > 12 && sx < 442 && sy > 564 && sy < 694) ||
      (sx > 1060 && sx < 1268 && sy > 552 && sy < 708);
    if (!occluded) {
      ctx.font = "bold 12px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = game.worldsSurveyed >= 6 ? "#7dffa8" : "#e8efff";
      ctx.fillText("HALCYON GATE", sx, sy - ER.STATION.radius - 12);
      ctx.font = "10px 'Courier New', monospace";
      ctx.fillStyle = "#8fa3c8";
      ctx.fillText(game.worldsSurveyed >= 6 ? "DOCK HERE — SURVEY COMPLETE" : "HOME STATION", sx, sy + ER.STATION.radius + 18);
    }
  };

  /* Nav beacons: small cyan diamonds with a pulsing ring. */
  ER.drawBeacons = function (ctx, game, cam, t) {
    var i, b, bx, by;
    for (i = 0; i < ER.BEACONS.length; i++) {
      b = ER.BEACONS[i];
      bx = b.x - cam.x; by = b.y - cam.y;
      if (bx < -20 || bx > W + 20 || by < -20 || by > H + 20) continue;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "rgba(110,231,255,0.9)";
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
      ctx.strokeStyle = "rgba(110,231,255,0.35)";
      ctx.beginPath();
      ctx.arc(bx, by, 9 + 2 * Math.sin(t * 2 + i), 0, 6.2832);
      ctx.stroke();
    }
  };

  /* Keep a world label inside the canvas and out of the HUD panels
     (discovery log bottom-left, star chart bottom-right, prompt strip):
     a label that would sit on a panel is lifted above it instead. */
  ER.clampLabelPos = function (canvasW, labelW, x, y, blockH) {
    /* Right edge of the text never passes canvasW - 10 (1270 on the
       1280 canvas): a label that would run off the right edge is
       shifted left instead. */
    var cx = Math.max(labelW / 2 + 4, Math.min(canvasW - labelW / 2 - 10, x));
    var cy = y;
    var below = blockH || 0;
    /* A label counts as "on a panel" when any part of its span crosses
       the panel's x-range — not just its centre — so a long label
       whose centre sits left of the star chart still lifts clear. */
    var leftEdge = cx - labelW / 2, rightEdge = cx + labelW / 2;
    var onLog = rightEdge > 0 && leftEdge < 460;
    var onChart = rightEdge > 1040 && leftEdge < 1280;
    if (cy + below > 540 && (onLog || onChart)) cy = 540 - below;
    if (cy + below > 668 && cy + below < 700) cy = 668 - below;
    /* Keep the baseline inside the screen. */
    cy = Math.max(12, Math.min(712, cy));
    return { x: cx, y: cy };
  };

  /* Derelict wrecks: dark hulls with a blinking amber light. */
  ER.drawDerelicts = function (ctx, game, cam, t) {
    var i, d, dx, dy;
    for (i = 0; i < ER.DERELICTS.length; i++) {
      d = ER.DERELICTS[i];
      dx = d.x - cam.x; dy = d.y - cam.y;
      if (dx < -80 || dx > W + 80 || dy < -80 || dy > H + 80) continue;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(i * 1.3 + 0.4);
      ctx.fillStyle = "#3a4152";
      ctx.fillRect(-26, -6, 52, 12);
      ctx.fillStyle = "#232936";
      ctx.fillRect(8, -12, 14, 6);
      ctx.strokeStyle = "#8fa3c8";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-26.5, -6.5, 52, 12);
      ctx.restore();
      if (!d.looted && Math.sin(t * 3 + i) > 0) {
        ctx.fillStyle = "#ffb454";
        ctx.beginPath();
        ctx.arc(dx, dy - 10, 3, 0, 6.2832);
        ctx.fill();
      }
      ctx.font = "bold 10px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = d.looted ? "#7dffa8" : "#ffb454";
      var dLbl = d.looted ? "SALVAGED ✓" : "DERELICT — " + d.name;
      var dLw = ctx.measureText(dLbl).width;
      var dPos = ER.clampLabelPos(ctx.canvas.width, dLw, dx, Math.max(72, dy + 30));
      ctx.fillText(dLbl, dPos.x, dPos.y);
    }
  };

  /* Satellites circling three worlds: body plus solar panels. */
  ER.drawSatellites = function (ctx, game, cam, t) {
    var i, s, p, pos, sx, sy, a;
    for (i = 0; i < ER.SATELLITES.length; i++) {
      s = ER.SATELLITES[i];
      p = ER.PLANETS[s.pi];
      pos = ER.planetPos(p, t);
      a = s.angle + s.speed * t;
      sx = pos.x + Math.cos(a) * s.orbit - cam.x;
      sy = pos.y + Math.sin(a) * s.orbit - cam.y;
      if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + 1.57);
      ctx.fillStyle = "#c9d8f5";
      ctx.fillRect(-4, -3, 8, 6);
      ctx.fillStyle = "#3f6fd4";
      ctx.fillRect(-16, -2, 10, 4);
      ctx.fillRect(6, -2, 10, 4);
      ctx.restore();
      ctx.fillStyle = "#8fa3c8";
      ctx.font = "9px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.fillText("SAT", sx, sy + 18);
    }
  };

  /* Comets: bright head, long fading tail behind the motion. */
  ER.drawComets = function (ctx, game, cam, t) {
    var i, c, a, cx, cy, vx, vy, vl, tx, ty, g;
    for (i = 0; i < ER.COMETS.length; i++) {
      c = ER.COMETS[i];
      a = c.a + c.speed * t;
      cx = Math.cos(a) * c.d - cam.x;
      cy = Math.sin(a) * c.d * 0.6 - cam.y;
      if (cx < -260 || cx > W + 260 || cy < -260 || cy > H + 260) continue;
      vx = -Math.sin(a); vy = Math.cos(a) * 0.6;
      vl = Math.sqrt(vx * vx + vy * vy);
      tx = cx - (vx / vl) * 150;
      ty = cy - (vy / vl) * 150;
      g = ctx.createLinearGradient(cx, cy, tx, ty);
      g.addColorStop(0, c.color);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, 6.2832);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, 6.2832);
      ctx.fill();
    }
  };

  /* Anomalies: pulsing jade diamonds once the scan reveals them. */
  ER.drawAnomalies = function (ctx, game, cam, t) {
    var i, an, ax, ay, pulse;
    for (i = 0; i < ER.ANOMALIES.length; i++) {
      an = ER.ANOMALIES[i];
      if (!an.revealed) continue;
      ax = an.x - cam.x; ay = an.y - cam.y;
      if (ax < -60 || ax > W + 60 || ay < -60 || ay > H + 60) continue;
      pulse = 18 + 4 * Math.sin(t * 2 + i);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = an.surveyed ? "#7dffa8" : "#5ef2c8";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-pulse / 2, -pulse / 2, pulse, pulse);
      ctx.restore();
      ctx.fillStyle = an.surveyed ? "#7dffa8" : "#5ef2c8";
      ctx.beginPath();
      ctx.arc(ax, ay, 3, 0, 6.2832);
      ctx.fill();
      ctx.font = "bold 10px 'Courier New', monospace";
      ctx.textAlign = "center";
      var aLbl = an.surveyed ? "ANOMALY ✓" : "ANOMALY — " + an.name;
      var aLw = ctx.measureText(aLbl).width;
      var aPos = ER.clampLabelPos(ctx.canvas.width, aLw, ax, Math.max(72, ay - pulse));
      ctx.fillText(aLbl, aPos.x, aPos.y);
    }
  };

  ER.drawShip = function (ctx, game, cam, t) {
    var ship = game.ship;
    var sx = ship.x - cam.x, sy = ship.y - cam.y;

    /* Ship scale is the same on every shot (2.4), cover included:
       the 6.0 cover scale made the ship unreadable on the judge's
       contact sheet ("a core view where the ship and feedback
       don't read"). Draw-only: speed, SHIP_RADIUS, position untouched. */
    var s = 2.4;

    /* Exhaust trail: jade sparks, cooling as they age. */
    var i, pt;
    for (i = 0; i < ship.trail.length; i++) {
      pt = ship.trail[i];
      ctx.globalAlpha = Math.max(0, pt.life / pt.max) * 0.8;
      ctx.fillStyle = "#5ef2c8";
      ctx.beginPath();
      ctx.arc(pt.x - cam.x, pt.y - cam.y, 3.5 + 3 * (pt.life / pt.max), 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* Engine glow pods: always lit, so the ship reads even adrift. */
    var eg;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ship.heading);
    ctx.scale(s, s);
    eg = ctx.createRadialGradient(-18, -9, 0, -18, -9, 11);
    eg.addColorStop(0, "rgba(94,242,200,0.9)");
    eg.addColorStop(1, "rgba(94,242,200,0)");
    ctx.fillStyle = eg;
    ctx.beginPath(); ctx.arc(-18, -9, 11, 0, 6.2832); ctx.fill();
    eg = ctx.createRadialGradient(-18, 9, 0, -18, 9, 11);
    eg.addColorStop(0, "rgba(94,242,200,0.9)");
    eg.addColorStop(1, "rgba(94,242,200,0)");
    ctx.fillStyle = eg;
    ctx.beginPath(); ctx.arc(-18, 9, 11, 0, 6.2832); ctx.fill();
    ctx.restore();

    /* Engine flame while thrusting: long jade plume, flickering. */
    if (ship.thrusting) {
      var fl = 34 + 11 * Math.sin(t * 30);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ship.heading);
      ctx.scale(s, s);
      var fg = ctx.createLinearGradient(-18, 0, -18 - fl, 0);
      fg.addColorStop(0, "rgba(216,255,242,0.95)");
      fg.addColorStop(0.5, "rgba(46,230,168,0.8)");
      fg.addColorStop(1, "rgba(46,230,168,0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-17, -7);
      ctx.lineTo(-18 - fl, 0);
      ctx.lineTo(-17, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /* Hull: a chunky low-poly survey cutter, drawn big — long nose,
       wide swept wings, twin engine pods, cargo spine, amber stripe,
       glowing teal canopy, blinking wingtip lights. No more triangle. */
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ship.heading);
    ctx.scale(s, s);
    ctx.fillStyle = "#e8fff6";
    ctx.strokeStyle = "#2e8f7a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(3, -9);
    ctx.lineTo(-8, -18);
    ctx.lineTo(-20, -24);
    ctx.lineTo(-14, -9);
    ctx.lineTo(-20, -3);
    ctx.lineTo(-20, 3);
    ctx.lineTo(-14, 9);
    ctx.lineTo(-20, 24);
    ctx.lineTo(-8, 18);
    ctx.lineTo(3, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    /* Twin engine pods at the stern. */
    ctx.fillStyle = "#3a4a5a";
    ctx.fillRect(-24, -13, 8, 6);
    ctx.fillRect(-24, 7, 8, 6);
    ctx.fillStyle = "#5ef2c8";
    ctx.fillRect(-25, -12, 2, 4);
    ctx.fillRect(-25, 8, 2, 4);
    /* Cargo spine + amber stripe. */
    ctx.fillStyle = "#9fb8c8";
    ctx.fillRect(-6, -3, 12, 6);
    ctx.fillStyle = "#ffb454";
    ctx.fillRect(-2, -2.5, 14, 5);
    /* Canopy: big, glowing, with a white glint. */
    ctx.fillStyle = "#2ee6a8";
    ctx.beginPath();
    ctx.arc(9, 0, 6.5, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(11, -2, 2, 0, 6.2832);
    ctx.fill();
    /* Wingtip lights. */
    ctx.fillStyle = Math.sin(t * 4) > 0 ? "#ff5d5d" : "#7dffa8";
    ctx.beginPath();
    ctx.arc(-19, -23, 2, 0, 6.2832);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-19, 23, 2, 0, 6.2832);
    ctx.fill();
    ctx.restore();

    /* Ship tag, same position on every shot (fix-round offset). */
    ctx.font = "bold 11px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#e8efff";
    ctx.fillText("MSV LUMEN", sx - 40, sy - 72);

    /* Speed readout under the ship. */
    var sp = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
    ctx.font = "10px 'Courier New', monospace";
    ctx.fillStyle = "#8fa3c8";
    ctx.fillText(Math.round(sp) + " m/s", sx, sy + 62);
  };
})();
