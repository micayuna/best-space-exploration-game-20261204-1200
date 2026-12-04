/* world.js — Ember Reach system data: the star, six worlds, survey sites,
   hazards, and the seeded random generator that keeps every frame stable. */
(function () {
  "use strict";

  var ER = window.ER || (window.ER = {});

  /* Deterministic RNG (mulberry32). Every star, rock and nebula in the game
     comes from one seed, so a screenshot seed always renders the same sky. */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  ER.mulberry32 = mulberry32;

  ER.WORLD_RADIUS = 2600;
  ER.MISSION_SECONDS = 720; /* 12:00 on the mission clock. */
  ER.STORM_WARN_AT = 180; /* Storm warning banner under 3 minutes left. */

  /* Resources: label, HUD colour, score value per unit. */
  ER.RESOURCES = {
    he3: { label: "He-3", color: "#ffd166", value: 10 },
    ice: { label: "H2O ICE", color: "#7dd8ff", value: 8 },
    xeno: { label: "XENO", color: "#c792ff", value: 25 },
    relic: { label: "RELIC", color: "#ff8fb0", value: 40 }
  };

  /* The star Ember sits at the origin; everything orbits it. */
  ER.STAR = { x: 0, y: 0, radius: 130, name: "EMBER", color: "#ffb347", core: "#fff3c4" };

  /* Halcyon Gate, the home station. Fixed position, close to the star. */
  ER.STATION = { x: 430, y: -330, radius: 34, name: "HALCYON GATE" };

  /* Six worlds. orbit = distance from Ember, speed = radians per second,
     angle = starting angle, size = drawn radius in px. Each world hides
     two or three survey sites; surveying one site marks its world done. */
  ER.PLANETS = [
    {
      id: "cinder", name: "CINDER", kind: "scorched world",
      orbit: 560, size: 46, speed: 0.020, angle: 0.7,
      color: "#c96b3a", dark: "#6e3418", light: "#f2a868", band: "#8a4a26",
      sites: [
        { name: "Ashen Flats", a: 0.5, d: 74, res: "he3", amt: 14, note: "Helium-3 locked in basalt glass." },
        { name: "Magma Vent", a: 2.7, d: 68, res: "he3", amt: 18, note: "Vent gas runs hot with Helium-3." }
      ]
    },
    {
      id: "veyl", name: "VEYL", kind: "dune world",
      orbit: 900, size: 58, speed: 0.014, angle: 2.4,
      color: "#d9a05b", dark: "#8a5f2c", light: "#f4d194", band: "#b57e3e",
      sites: [
        { name: "Glass Dunes", a: 1.1, d: 88, res: "ice", amt: 12, note: "Fused sand hides buried water ice." },
        { name: "Buried Relay", a: 3.6, d: 82, res: "relic", amt: 1, note: "A dead relay, older than the Gate." },
        { name: "Salt Pan", a: 5.2, d: 92, res: "ice", amt: 10, note: "Brine flats, easy ice to lift." }
      ]
    },
    {
      id: "thessa", name: "THESSA", kind: "ocean world",
      orbit: 1240, size: 66, speed: 0.010, angle: 4.1,
      color: "#2e7fb8", dark: "#14486e", light: "#7cc7ee", band: "#3f9bd4",
      sites: [
        { name: "Coral Shelf", a: 0.9, d: 98, res: "ice", amt: 16, note: "Shallow shelf, clean water ice." },
        { name: "Sunken Archive", a: 3.1, d: 92, res: "relic", amt: 1, note: "A vault under the waves. It hums." },
        { name: "Kelp Gyre", a: 5.4, d: 100, res: "xeno", amt: 6, note: "Xenocrystal grows in the gyre." }
      ]
    },
    {
      id: "korr", name: "KORR", kind: "ice world",
      orbit: 1620, size: 54, speed: 0.0075, angle: 5.5,
      color: "#a8c8e0", dark: "#5d7f9c", light: "#e8f4ff", band: "#c3d9ec",
      sites: [
        { name: "Frost Caves", a: 1.8, d: 84, res: "ice", amt: 18, note: "Cave ice, pure and cold." },
        { name: "Ice Ridge", a: 4.4, d: 80, res: "xeno", amt: 5, note: "Xenocrystal veins in the ridge." }
      ]
    },
    {
      id: "sable", name: "SABLE", kind: "ringed giant",
      orbit: 2050, size: 92, speed: 0.005, angle: 1.5,
      color: "#c98f4e", dark: "#7a5222", light: "#f0c184", band: "#a87438",
      ring: true,
      sites: [
        { name: "Ring Shards", a: 0.3, d: 150, res: "he3", amt: 20, note: "Ring ice rich in Helium-3." },
        { name: "Storm Eye", a: 2.9, d: 132, res: "xeno", amt: 8, note: "Xenocrystal rides the storm." },
        { name: "Shepherd Moon", a: 4.8, d: 158, res: "relic", amt: 1, note: "A small moon with a carved door." }
      ]
    },
    {
      id: "nyx", name: "NYX", kind: "dark world",
      orbit: 2420, size: 48, speed: 0.0038, angle: 3.3,
      color: "#5a5f8a", dark: "#2c2f4d", light: "#9aa2d6", band: "#43486e",
      sites: [
        { name: "Dark Monolith", a: 2.0, d: 76, res: "relic", amt: 2, note: "A monolith that was never built by us." },
        { name: "Frozen Vault", a: 4.9, d: 72, res: "xeno", amt: 9, note: "Xenocrystal sleeps in the vault." }
      ]
    }
  ];

  /* Asteroid belt between Korr and Sable. Rocks are seeded, never random
     at draw time, so the belt looks identical in every screenshot. */
  ER.BELT = { inner: 1780, outer: 1920, count: 110 };

  /* Ion storms: drifting inside one drains fuel fast and rattles the hull. */
  ER.ION_ZONES = [
    { x: -1150, y: 620, r: 210, name: "ION STORM" },
    { x: 1480, y: -1080, r: 180, name: "ION STORM" }
  ];

  /* Build the fixed sky for one seed: starfield, nebula blobs, belt rocks. */
  ER.buildSky = function (seed) {
    var rng = mulberry32(seed);
    var stars = [];
    var i;
    for (i = 0; i < 260; i++) {
      stars.push({
        x: (rng() * 2 - 1) * 3200,
        y: (rng() * 2 - 1) * 3200,
        r: 0.6 + rng() * 1.7,
        tw: rng() * 6.28,
        warm: rng() < 0.25
      });
    }
    var nebulae = [];
    for (i = 0; i < 9; i++) {
      nebulae.push({
        x: (rng() * 2 - 1) * 2800,
        y: (rng() * 2 - 1) * 2800,
        r: 320 + rng() * 420,
        hue: rng()
      });
    }
    var rocks = [];
    for (i = 0; i < ER.BELT.count; i++) {
      var a = rng() * 6.2832;
      var d = ER.BELT.inner + rng() * (ER.BELT.outer - ER.BELT.inner);
      rocks.push({
        x: Math.cos(a) * d,
        y: Math.sin(a) * d,
        r: 3 + rng() * 9,
        spin: rng() * 6.28
      });
    }
    return { stars: stars, nebulae: nebulae, rocks: rocks };
  };

  /* Where a planet is at mission time t (seconds). */
  ER.planetPos = function (planet, t) {
    var a = planet.angle + planet.speed * t;
    return { x: Math.cos(a) * planet.orbit, y: Math.sin(a) * planet.orbit };
  };

  /* Where a survey site is at mission time t (it rides its planet). */
  ER.sitePos = function (planet, site, t) {
    var p = ER.planetPos(planet, t);
    return {
      x: p.x + Math.cos(site.a) * (planet.size + site.d),
      y: p.y + Math.sin(site.a) * (planet.size + site.d)
    };
  };

  ER.distance = function (ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    return Math.sqrt(dx * dx + dy * dy);
  };

  ER.clamp = function (v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  };

  ER.formatClock = function (seconds) {
    var s = Math.max(0, Math.ceil(seconds));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
  };
})();
