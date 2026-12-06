/* ship.js — the survey ship MSV Lumen: thrust, inertia, gravity, fuel,
   hull, and keyboard + mouse input (waypoints). */
(function () {
  "use strict";

  var ER = window.ER;

  ER.THRUST = 170; /* px per second squared while thrusting. */
  ER.MAX_SPEED = 420;
  ER.FUEL_BURN = 2.6; /* fuel per second of thrust. */
  ER.SHIP_RADIUS = 18; /* collision radius, matches the bigger hull. */

  /* A fresh ship, parked beside Halcyon Gate at mission start. */
  ER.createShip = function () {
    return {
      x: ER.STATION.x + 70,
      y: ER.STATION.y + 55,
      vx: 0, vy: 0,
      heading: -0.6,
      fuel: 100, hull: 100,
      thrusting: false,
      thrustDir: 0,
      waypoint: null,
      trail: [] /* engine exhaust, newest last. */
    };
  };

  /* Keyboard state. Keys are tracked by main.js; ship.js only reads them. */
  ER.keysDown = {};

  /* Read the held keys and mouse waypoint into a thrust vector. Returns
     true while any thrust is applied. */
  ER.readThrustInput = function (ship) {
    var k = ER.keysDown;
    var dx = 0, dy = 0;
    if (k["ArrowLeft"] || k["KeyA"]) dx -= 1;
    if (k["ArrowRight"] || k["KeyD"]) dx += 1;
    if (k["ArrowUp"] || k["KeyW"]) dy -= 1;
    if (k["ArrowDown"] || k["KeyS"]) dy += 1;
    if (dx !== 0 || dy !== 0) {
      var len = Math.sqrt(dx * dx + dy * dy);
      ship.thrustDir = Math.atan2(dy / len, dx / len);
      ship.waypoint = null; /* manual thrust cancels the waypoint. */
      return true;
    }
    if (ship.waypoint) {
      var wx = ship.waypoint.x - ship.x;
      var wy = ship.waypoint.y - ship.y;
      var wd = Math.sqrt(wx * wx + wy * wy);
      if (wd < 26) {
        ship.waypoint = null;
        return false;
      }
      ship.thrustDir = Math.atan2(wy, wx);
      return true;
    }
    return false;
  };

  /* Gravity from Ember and the six worlds. Small, but it bends long
     routes — flying close to a planet is a shortcut with a price. */
  ER.gravityAt = function (x, y, t) {
    var gx = 0, gy = 0;
    var dx = ER.STAR.x - x, dy = ER.STAR.y - y;
    var d2 = dx * dx + dy * dy;
    var d = Math.sqrt(d2) + 1;
    var pull = 26000 / Math.max(d2, 90000);
    gx += (dx / d) * pull;
    gy += (dy / d) * pull;
    var i, p, pos, pdx, pdy, pd2, pp;
    for (i = 0; i < ER.PLANETS.length; i++) {
      p = ER.PLANETS[i];
      pos = ER.planetPos(p, t);
      pdx = pos.x - x; pdy = pos.y - y;
      pd2 = pdx * pdx + pdy * pdy;
      if (pd2 < 260 * 260) {
        pp = 9000 / Math.max(pd2, 2500);
        var pd = Math.sqrt(pd2) + 1;
        gx += (pdx / pd) * pp;
        gy += (pdy / pd) * pp;
      }
    }
    return { x: gx, y: gy };
  };

  /* One physics step. dt is seconds. Returns nothing; mutates the ship. */
  ER.updateShip = function (ship, dt, t, game) {
    var wantThrust = ER.readThrustInput(ship);
    ship.thrusting = false;
    if (wantThrust && ship.fuel > 0) {
      ship.thrusting = true;
      ship.vx += Math.cos(ship.thrustDir) * ER.THRUST * dt;
      ship.vy += Math.sin(ship.thrustDir) * ER.THRUST * dt;
      ship.fuel = Math.max(0, ship.fuel - ER.FUEL_BURN * dt);
      ship.heading = ship.thrustDir;
      ER.spawnExhaust(ship);
    }
    var g = ER.gravityAt(ship.x, ship.y, t);
    ship.vx += g.x * dt;
    ship.vy += g.y * dt;
    /* Gentle drag keeps drift controllable without killing the glide. */
    ship.vx *= Math.pow(0.995, dt * 60);
    ship.vy *= Math.pow(0.995, dt * 60);
    var sp = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
    if (sp > ER.MAX_SPEED) {
      ship.vx *= ER.MAX_SPEED / sp;
      ship.vy *= ER.MAX_SPEED / sp;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    /* Soft edge of the surveyed belt: the void pushes you back. */
    var dc = Math.sqrt(ship.x * ship.x + ship.y * ship.y);
    if (dc > ER.WORLD_RADIUS + 200) {
      ship.x *= (ER.WORLD_RADIUS + 200) / dc;
      ship.y *= (ER.WORLD_RADIUS + 200) / dc;
      ship.vx *= -0.35;
      ship.vy *= -0.35;
    }
    /* Ion storm drain. */
    var z, i;
    for (i = 0; i < ER.ION_ZONES.length; i++) {
      z = ER.ION_ZONES[i];
      if (ER.distance(ship.x, ship.y, z.x, z.y) < z.r) {
        ship.fuel = Math.max(0, ship.fuel - 4 * dt);
        if (game) game.inIonStorm = true;
      }
    }
    /* Exhaust trail ages out. */
    var j;
    for (j = ship.trail.length - 1; j >= 0; j--) {
      ship.trail[j].life -= dt;
      if (ship.trail[j].life <= 0) ship.trail.splice(j, 1);
    }
    return sp;
  };

  ER.spawnExhaust = function (ship) {
    var bx = ship.x - Math.cos(ship.heading) * 26;
    var by = ship.y - Math.sin(ship.heading) * 26;
    var px = -Math.sin(ship.heading), py = Math.cos(ship.heading);
    var j;
    for (j = 0; j < 2; j++) {
      var side = (j === 0 ? -9 : 9);
      ship.trail.push({
        x: bx + px * side, y: by + py * side,
        vx: -Math.cos(ship.heading) * 60 + (Math.random() - 0.5) * 30,
        vy: -Math.sin(ship.heading) * 60 + (Math.random() - 0.5) * 30,
        life: 0.45, max: 0.45
      });
    }
    if (ship.trail.length > 48) ship.trail.shift();
  };

  /* Asteroid collision: bounce off, lose hull, log it. */
  ER.checkAsteroids = function (ship, sky, game) {
    var i, r, d;
    for (i = 0; i < sky.rocks.length; i++) {
      r = sky.rocks[i];
      d = ER.distance(ship.x, ship.y, r.x, r.y);
      if (d < r.r + ER.SHIP_RADIUS) {
        var nx = (ship.x - r.x) / (d || 1);
        var ny = (ship.y - r.y) / (d || 1);
        ship.x = r.x + nx * (r.r + ER.SHIP_RADIUS + 1);
        ship.y = r.y + ny * (r.r + ER.SHIP_RADIUS + 1);
        var dot = ship.vx * nx + ship.vy * ny;
        if (dot < 0) {
          ship.vx -= 1.7 * dot * nx;
          ship.vy -= 1.7 * dot * ny;
        }
        if (!game || game.time - (game.lastHitAt || -99) > 1.2) {
          ship.hull = Math.max(0, ship.hull - 7);
          if (game) {
            game.lastHitAt = game.time;
            ER.addLog(game, "HULL", "Asteroid strike — hull " + Math.round(ship.hull) + "%.");
            ER.playSound("hit");
          }
        }
      }
    }
  };

  /* Star collision: the one place you never fly. */
  ER.checkStar = function (ship, game) {
    var d = ER.distance(ship.x, ship.y, ER.STAR.x, ER.STAR.y);
    if (d < ER.STAR.radius + ER.SHIP_RADIUS) {
      var nx = (ship.x - ER.STAR.x) / (d || 1);
      var ny = (ship.y - ER.STAR.y) / (d || 1);
      ship.x = ER.STAR.x + nx * (ER.STAR.radius + ER.SHIP_RADIUS + 2);
      ship.y = ER.STAR.y + ny * (ER.STAR.radius + ER.SHIP_RADIUS + 2);
      ship.vx = nx * 120;
      ship.vy = ny * 120;
      ship.hull = Math.max(0, ship.hull - 12);
      if (game) {
        ER.addLog(game, "WARN", "Too close to Ember — hull scorched.");
        ER.playSound("hit");
      }
    }
  };
})();
