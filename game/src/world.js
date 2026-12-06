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

  /* Contracts: named delivery jobs the Gate pays for. Deliver the cargo
     at Halcyon Gate to bank credits. A contract is a decision: haul
     cargo home now, or keep surveying and risk the storm clock. */
  ER.CONTRACTS = [
    { id: "he3-run", title: "HE-3 RUN", res: "he3", amt: 40,
      text: "Deliver 40 He-3 to Halcyon Gate", reward: 120 },
    { id: "ice-haul", title: "ICE HAUL", res: "ice", amt: 30,
      text: "Deliver 30 H2O ICE to Halcyon Gate", reward: 90 },
    { id: "relic-return", title: "RELIC RETURN", res: "relic", amt: 3,
      text: "Deliver 3 RELIC to Halcyon Gate", reward: 200 }
  ];

  /* One poetic name per world, for the sector map and the log. */
  ER.PLANET_TALES = {
    cinder: "The Furnace Hymn",
    veyl: "The Green Glass Road",
    thessa: "The Dusk Garden",
    korr: "The Singing Caves",
    sable: "The Patient Eye",
    nyx: "The Warm Stone"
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
        { name: "Ashen Flats", a: 0.5, d: 74, res: "he3", amt: 14, story: "The Furnace Hymn", note: "Basalt glass, still warm from the first fire. The flats hum when the wind crosses them, low as a furnace remembering." },
        { name: "Magma Vent", a: 2.7, d: 68, res: "he3", amt: 18, story: "Heart of Cinder", note: "The vent breathes in slow sighs. Old surveyors called it the Heart of Cinder, and left a marker no one has ever moved." }
      ]
    },
    {
      id: "veyl", name: "VEYL", kind: "dune world",
      orbit: 900, size: 58, speed: 0.014, angle: 2.4,
      color: "#d9a05b", dark: "#8a5f2c", light: "#f4d194", band: "#b57e3e",
      sites: [
        { name: "Glass Dunes", a: 1.1, d: 88, res: "ice", amt: 12, story: "The Green Glass Road", note: "Dunes of fused sand, green as bottle glass. Under the crest, a buried road runs straight toward the sun." },
        { name: "Buried Relay", a: 3.6, d: 82, res: "relic", amt: 1, story: "Amara's Relay", note: "A relay older than the Gate, its dish still pointed home. Someone scratched a name into its base: AMARA." },
        { name: "Salt Pan", a: 5.2, d: 92, res: "ice", amt: 10, story: "The Bone-White Sea", note: "Brine flats white as bone. The salt crunches underfoot and tastes, impossibly, of rain." }
      ]
    },
    {
      id: "thessa", name: "THESSA", kind: "ocean world",
      orbit: 1240, size: 66, speed: 0.010, angle: 4.1,
      color: "#2e7fb8", dark: "#14486e", light: "#7cc7ee", band: "#3f9bd4",
      sites: [
        { name: "Coral Shelf", a: 0.9, d: 98, res: "ice", amt: 16, story: "The Dusk Garden", note: "Coral the colour of dusk. Something gardens." },
        { name: "Sunken Archive", a: 3.1, d: 92, res: "relic", amt: 1, story: "The Library of Light", note: "A vault under the waves. Inside, the records are written in light — and the light is still on." },
        { name: "Kelp Gyre", a: 5.4, d: 100, res: "xeno", amt: 6, story: "The Lantern Gyre", note: "The gyre turns slow as a held breath. Xenocrystal grows along the kelp like lanterns hung for a festival." }
      ]
    },
    {
      id: "korr", name: "KORR", kind: "ice world",
      orbit: 1620, size: 54, speed: 0.0075, angle: 5.5,
      color: "#a8c8e0", dark: "#5d7f9c", light: "#e8f4ff", band: "#c3d9ec",
      sites: [
        { name: "Frost Caves", a: 1.8, d: 84, res: "ice", amt: 18, story: "The Singing Caves", note: "The caves sing when the cold deepens — thin, high notes, one per icicle, a chorus of ice." },
        { name: "Ice Ridge", a: 4.4, d: 80, res: "xeno", amt: 5, story: "The Blue Vein", note: "A ridge of blue ice, veined with crystal. The veins pulse, faintly, in time with the ship's own heartbeat." }
      ]
    },
    {
      id: "sable", name: "SABLE", kind: "ringed giant",
      orbit: 2050, size: 92, speed: 0.005, angle: 1.5,
      color: "#c98f4e", dark: "#7a5222", light: "#f0c184", band: "#a87438",
      ring: true,
      sites: [
        { name: "Ring Shards", a: 0.3, d: 150, res: "he3", amt: 20, story: "The Fallen Ring", note: "Shards of the old ring, tumbling slow. Each one carries a layer of dust from a world that is gone." },
        { name: "Storm Eye", a: 2.9, d: 132, res: "xeno", amt: 8, story: "The Patient Eye", note: "The storm's eye is calm as a held gaze. Inside it, the wind writes and rewrites the same word: STAY." },
        { name: "Shepherd Moon", a: 4.8, d: 158, res: "relic", amt: 1, story: "The Open Door", note: "A small moon with a carved door. The door is open. No footprints lead in — or out." }
      ]
    },
    {
      id: "nyx", name: "NYX", kind: "dark world",
      orbit: 2420, size: 48, speed: 0.0038, angle: 3.3,
      color: "#5a5f8a", dark: "#2c2f4d", light: "#9aa2d6", band: "#43486e",
      sites: [
        { name: "Dark Monolith", a: 2.0, d: 76, res: "relic", amt: 2, story: "The Warm Stone", note: "A monolith that was never built by us. It is warm to the touch, and it is listening." },
        { name: "Frozen Vault", a: 4.9, d: 72, res: "xeno", amt: 9, story: "The Dreaming Vault", note: "Xenocrystal sleeps in the vault, dreaming in colours no one has named yet." }
      ]
    }
  ];

  /* Bright identity palette (round-2 rework): every world gets one loud,
     unmistakable colour, so the six read apart even in a small shot. */
  (function () {
    var pal = {
      cinder: { color: "#e8542f", dark: "#7a1e08", light: "#ffb347", band: "#ff7a3c", detail: "craters" },
      veyl: { color: "#f2b234", dark: "#8a5a10", light: "#ffe08a", band: "#d98f1f", detail: "dunes" },
      thessa: { color: "#1fa8e0", dark: "#0a4d75", light: "#8fe8ff", band: "#35c4f0", detail: "waves" },
      korr: { color: "#cfeeff", dark: "#6fa8c8", light: "#ffffff", band: "#9fd8f0", detail: "cracks" },
      sable: { color: "#f0a832", dark: "#8a5410", light: "#ffd98a", band: "#d98f2b", detail: "bands" },
      nyx: { color: "#8a5cf0", dark: "#3a2070", light: "#c9a6ff", band: "#6a3fd0", detail: "glow" }
    };
    var i, p, q;
    for (i = 0; i < ER.PLANETS.length; i++) {
      p = ER.PLANETS[i];
      q = pal[p.id];
      if (!q) continue;
      p.color = q.color; p.dark = q.dark; p.light = q.light;
      p.band = q.band; p.detail = q.detail;
    }
  })();

  /* Asteroid belt between Korr and Sable. Rocks are seeded, never random
     at draw time, so the belt looks identical in every screenshot. */
  ER.BELT = { inner: 1780, outer: 1920, count: 220 };

  /* Ion storms: drifting inside one drains fuel fast and rattles the hull. */
  ER.ION_ZONES = [
    { x: -1150, y: 620, r: 210, name: "ION STORM" },
    { x: 1480, y: -1080, r: 180, name: "ION STORM" }
  ];

  /* Derelict wrecks: fly close and press F to salvage their cargo. */
  ER.DERELICTS = [
    { x: -1560, y: 1080, name: "DERELICT HAULER", res: "relic", amt: 1, note: "A hauler, crew gone, cargo intact. The galley coffee is still warm — the crew left in a hurry, or never left at all." },
    { x: 1250, y: -950, name: "DERELICT SURVEYOR", res: "xeno", amt: 5, note: "A surveyor that saw too much. Its log ends mid-sentence, the last word underlined twice: TURN BACK." },
    { x: 620, y: -1420, name: "DERELICT SHUTTLE", res: "he3", amt: 12, note: "A shuttle, tanks still half full. A child's drawing is taped to the console: a ship, a star, a door." },
    { x: 1750, y: 620, name: "DERELICT PROBE", res: "xeno", amt: 5, note: "A probe, still warm, still talking. It repeats one set of coordinates, over and over, patient as a prayer." },
    { x: -2613, y: 806, name: "DERELICT FREIGHTER", res: "ice", amt: 10, note: "A freighter, holds burst open. The manifest lists cargo that was never loaded — and cargo that was never meant to be." }
  ];

  /* Anomalies: strange signals. Scan (E) to reveal, fly close and
     press F to investigate. */
  ER.ANOMALIES = [
    { x: -1850, y: 560, name: "WHISPER SIGNAL", res: "xeno", amt: 4, note: "A signal that answers in your own voice. It knows your name — and the name you almost chose." },
    { x: 1150, y: -700, name: "GRAVITY LENS", res: "xeno", amt: 4, note: "Light bends here for no reason at all. For a moment, the stars spell something. Then they forget." },
    { x: 1000, y: 1100, name: "DEAD RELAY", res: "relic", amt: 1, note: "An old relay, still warm, still talking. It broadcasts a lullaby to a colony that no longer exists." }
  ];

  /* Comets: bright heads, long tails, always moving. */
  ER.COMETS = [
    { a: -2.45, d: 2300, speed: 0.02, color: "#8fe8ff" },
    { a: -3.14, d: 1900, speed: 0.015, color: "#ffb3d9" }
  ];

  /* Satellites riding three of the worlds. pi = planet index. */
  ER.SATELLITES = [
    { pi: 2, orbit: 120, speed: 0.3, angle: 2.0 },
    { pi: 4, orbit: 150, speed: 0.25, angle: 0.5 },
    { pi: 3, orbit: 110, speed: 0.35, angle: 4.0 }
  ];

  /* Nav beacons: small cyan diamonds that fill the empty dark. */
  ER.BEACONS = [
    { x: -2400, y: 700 }, { x: -1700, y: 1050 }, { x: 900, y: -600 },
    { x: -800, y: -1200 }, { x: 300, y: 1500 }, { x: 1500, y: 1300 },
    { x: -2600, y: -500 }, { x: 600, y: 900 }
  ];

  /* Build the fixed sky for one seed: starfield, nebula blobs, belt rocks. */
  ER.buildSky = function (seed) {
    var rng = mulberry32(seed);
    var stars = [];
    var i;
    var tints = ["#cfe3ff", "#ffe9c4", "#ffc4e8", "#aef7ff", "#ffe08a"];
    for (i = 0; i < 520; i++) {
      stars.push({
        x: (rng() * 2 - 1) * 3200,
        y: (rng() * 2 - 1) * 3200,
        r: 0.6 + rng() * 1.9,
        tw: rng() * 6.28,
        warm: rng() < 0.25,
        c: tints[Math.floor(rng() * tints.length)]
      });
    }
    var nebulae = [];
    for (i = 0; i < 14; i++) {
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
        r: 4 + rng() * 11,
        spin: rng() * 6.28,
        ore: i % 15 === 0,
        mined: false
      });
    }
    /* Fresh run: anomalies unrevealed, derelicts unlooted. */
    var k;
    for (k = 0; k < ER.ANOMALIES.length; k++) {
      ER.ANOMALIES[k].revealed = false;
      ER.ANOMALIES[k].surveyed = false;
    }
    for (k = 0; k < ER.DERELICTS.length; k++) {
      ER.DERELICTS[k].looted = false;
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
