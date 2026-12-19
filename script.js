// JULGRAN – en tredimensionell modell ritad på en vanlig 2D-canvas.
// Inga externa bibliotek eller bilder behövs.

const canvas = document.querySelector("#julgran");
const ctx = canvas.getContext("2d");
const restartButton = document.querySelector("#restart");
const pauseButton = document.querySelector("#pause");

const WIDTH = 620;
const HEIGHT = 580;
const TREE_HEIGHT = 355;
const TAU = Math.PI * 2;
const GROW_TIME = 6.5;

// 1. Hjälpfunktioner och data ------------------------------------------

// Easing gör att animationen börjar och slutar mjukt.
function ease(value) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}

// Ett reproducerbart slumptal så granen behåller sin form när den startas om.
let seed = 2612;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

function radiusAt(y) {
  const u = Math.max(0, Math.min(1, y / TREE_HEIGHT));
  // Konisk form med små vågor som ger granen flera grenvåningar.
  return Math.max(2, 167 * (1 - u) ** 0.91 *
    (0.90 + 0.10 * Math.cos(u * TAU * 7)));
}

const needleColors = [
  "#0b2922", "#11382a", "#164533", "#20523c",
  "#2b6048", "#3b7052", "#547857"
];
const needles = [];
const decorations = [];
const lights = [];
const snow = [];

// Varje barr har en startpunkt och en slutpunkt i 3D (x, y, z).
for (let ring = 0; ring < 34; ring++) {
  const y = 16 + ring * 9.9;
  const radius = radiusAt(y);
  const numberOfBranches = Math.max(5, Math.round(13 * (1 - y / 480)));

  for (let b = 0; b < numberOfBranches; b++) {
    const angle = b / numberOfBranches * TAU + ring * 0.77 + random() * 0.32;
    const length = radius * (0.79 + random() * 0.27);
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);

    // Sprid barren längs grenen, även åt sidorna.
    const count = 32 + Math.round(length * 0.39);
    for (let n = 0; n < count; n++) {
      const along = random() ** 0.55;
      const side = (random() - 0.5) * length * 0.33 * Math.sin(along * Math.PI);
      const x = dx * length * along - dz * side;
      const z = dz * length * along + dx * side;
      const baseY = y + 9 * along + (random() - 0.5) * 10;
      const direction = angle + (random() - 0.5) * 2.8;
      const needleLength = 6 + random() * (9 + length * 0.023);
      needles.push({
        x, y: baseY, z,
        x2: x + Math.cos(direction) * needleLength,
        y2: baseY + (random() - 0.26) * 13,
        z2: z + Math.sin(direction) * needleLength,
        color: Math.floor(random() ** 1.45 * needleColors.length),
        delay: 0.45 + y / TREE_HEIGHT * (GROW_TIME - 1.05) + random() * 0.28
      });
    }
  }
}

// Julkulor på olika höjder, placerade runt hela granen.
for (let i = 0; i < 80; i++) {
  const y = 18 + (i + random()) / 80 * 304;
  const angle = i * 2.399963 + random() * 0.45;
  const radius = radiusAt(y) * (0.96 + random() * 0.11) + 3;
  decorations.push({
    x: Math.cos(angle) * radius,
    y,
    z: Math.sin(angle) * radius,
    radius: 5.4 + random() * 3.1,
    color: ["red", "gold", "red", "pearl"][Math.floor(random() * 4)],
    delay: 0.9 + y / TREE_HEIGHT * (GROW_TIME - 0.85)
  });
}

// En spiral av små lampor. Sinus och cosinus skapar cirklar runt granen.
for (let i = 0; i < 210; i++) {
  const u = i / 209;
  const y = 15 + u * 321;
  const angle = u * TAU * 6.3;
  const radius = radiusAt(y) + 7;
  lights.push({
    x: Math.cos(angle) * radius,
    y,
    z: Math.sin(angle) * radius,
    delay: 0.85 + u * (GROW_TIME - 0.8),
    phase: random() * TAU
  });
}

for (let i = 0; i < 145; i++) {
  snow.push({
    x: random() * WIDTH,
    y: random() * HEIGHT,
    size: 0.35 + random() ** 2 * 2.1,
    speed: 9 + random() * 26,
    phase: random() * TAU,
    alpha: 0.22 + random() * 0.6
  });
}

// 2. Rita julkulor och lampor en gång, på små hjälpcanvaser --------------

function sprite(size, draw) {
  const image = document.createElement("canvas");
  image.width = size;
  image.height = size;
  draw(image.getContext("2d"), size / 2);
  return image;
}

const ballSprites = {};
const ballColors = {
  red: ["#ffe0ce", "#c82925", "#3b0809"],
  gold: ["#fff7b2", "#e7a02b", "#67400a"],
  pearl: ["#ffffff", "#e9d8a4", "#85734c"]
};

for (const [name, colors] of Object.entries(ballColors)) {
  ballSprites[name] = sprite(64, (g, c) => {
    // Metallfäste på toppen.
    g.fillStyle = "#d9b36b";
    g.fillRect(c - 4, 4, 8, 8);
    g.strokeStyle = "#e0c58c";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(c, 5, 3.7, Math.PI, 0);
    g.stroke();

    const color = g.createRadialGradient(c - 9, c - 10, 0, c, c, 24);
    color.addColorStop(0, colors[0]);
    color.addColorStop(0.35, colors[1]);
    color.addColorStop(0.84, colors[2]);
    color.addColorStop(1, colors[1]);
    g.fillStyle = color;
    g.beginPath();
    g.arc(c, c, 24, 0, TAU);
    g.fill();
    g.strokeStyle = "#ffffff65";
    g.lineWidth = 1.2;
    g.stroke();

    // Reflexen gör att kulan ser blank ut.
    g.fillStyle = "#fff9";
    g.beginPath();
    g.ellipse(c - 8, c - 12, 4, 6, 0.6, 0, TAU);
    g.fill();
    g.fillStyle = "#fff6";
    g.beginPath();
    g.ellipse(c + 10, c + 12, 2.7, 4.5, 0.8, 0, TAU);
    g.fill();
  });
}

const lightSprite = sprite(64, (g, c) => {
  const glow = g.createRadialGradient(c, c, 0, c, c, c);
  glow.addColorStop(0, "#fffde6");
  glow.addColorStop(0.10, "#fff9b7");
  glow.addColorStop(0.19, "#ffd269");
  glow.addColorStop(0.33, "#ffbd3c99");
  glow.addColorStop(0.55, "#ffc45233");
  glow.addColorStop(1, "#ffc45200");
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);
});

// 3. Omvandla 3D-koordinater till en position på Canvas -----------------

let cos = 1;
let sin = 0;

function project(x, y, z) {
  // Rotation runt y-axeln.
  const rotatedX = x * cos + z * sin;
  const rotatedZ = -x * sin + z * cos;

  // Perspektiv: saker närmare betraktaren blir lite större.
  const depth = rotatedZ * 0.985 + (y - 170) * 0.14;
  const scale = 670 / (670 - depth);

  return {
    x: WIDTH / 2 + rotatedX * scale,
    y: 310 - ((y - 170) * 0.985 - rotatedZ * 0.14) * scale,
    depth,
    scale
  };
}

function drawBackground() {
  const bg = ctx.createRadialGradient(310, 280, 20, 310, 280, 420);
  bg.addColorStop(0, "#12423e");
  bg.addColorStop(0.58, "#092c30");
  bg.addColorStop(1, "#031719");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Ljus på snön under granen.
  ctx.save();
  ctx.translate(310, 505);
  ctx.scale(1, 0.29);
  const floor = ctx.createRadialGradient(0, 0, 6, 0, 0, 315);
  floor.addColorStop(0, "#c8e4ed82");
  floor.addColorStop(0.43, "#8fb9cb69");
  floor.addColorStop(1, "#8fb9cb00");
  ctx.fillStyle = floor;
  ctx.fillRect(-315, -315, 630, 630);
  const shadow = ctx.createRadialGradient(0, 0, 5, 0, 0, 180);
  shadow.addColorStop(0, "#001a1bbe");
  shadow.addColorStop(1, "#001a1b00");
  ctx.fillStyle = shadow;
  ctx.fillRect(-180, -180, 360, 360);
  ctx.restore();
}

function drawSnow(time, foreground) {
  for (let i = 0; i < snow.length; i++) {
    if ((i % 3 === 0) !== foreground) continue;
    const flake = snow[i];
    const x = (flake.x + Math.sin(time * 0.6 + flake.phase) * 15 + WIDTH) % WIDTH;
    const y = (flake.y + time * flake.speed) % HEIGHT;
    ctx.fillStyle = `rgba(234,248,255,${flake.alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, flake.size, 0, TAU);
    ctx.fill();
  }
}

function drawTrunk(time) {
  const height = 28 + 322 * ease((time - 0.25) / GROW_TIME);
  const top = project(0, height, 0);
  const bottom = project(0, 0, 0);
  const w = 12 * bottom.scale;
  const trunk = ctx.createLinearGradient(bottom.x - w, 0, bottom.x + w, 0);
  trunk.addColorStop(0, "#2a170f");
  trunk.addColorStop(0.38, "#634026");
  trunk.addColorStop(0.59, "#875634");
  trunk.addColorStop(1, "#351e16");
  ctx.fillStyle = trunk;
  ctx.beginPath();
  ctx.moveTo(bottom.x - w, bottom.y);
  ctx.lineTo(top.x - w * 0.3, top.y);
  ctx.lineTo(top.x + w * 0.3, top.y);
  ctx.lineTo(bottom.x + w, bottom.y);
  ctx.quadraticCurveTo(bottom.x, bottom.y + 4, bottom.x - w, bottom.y);
  ctx.fill();
}

// 4. Rita granens delar i djupordning, bakifrån och fram ----------------

const BUCKETS = 36;
function bucketIndex(depth) {
  return Math.max(0, Math.min(BUCKETS - 1, Math.floor((depth + 205) / 410 * BUCKETS)));
}

function drawTree(time, angle) {
  cos = Math.cos(angle);
  sin = Math.sin(angle);
  drawTrunk(time);

  // Varje djupgrupp innehåller barr, julkulor och ljus.
  const buckets = Array.from({ length: BUCKETS }, () => ({
    needles: Array.from({ length: needleColors.length }, () => []),
    objects: []
  }));

  for (const needle of needles) {
    const s = ease((time - needle.delay) / 0.85);
    if (s <= 0) continue;
    // Grenarna växer ut från stammen i stället för att bara tona in.
    const a = project(needle.x * s, needle.y, needle.z * s);
    const b = project(needle.x2 * s, needle.y + (needle.y2 - needle.y) * s, needle.z2 * s);
    buckets[bucketIndex(a.depth)].needles[needle.color].push([a.x, a.y, b.x, b.y]);
  }

  for (const ball of decorations) {
    const s = ease((time - ball.delay) / 0.52);
    if (s === 0) continue;
    const p = project(ball.x, ball.y, ball.z);
    buckets[bucketIndex(p.depth)].objects.push({ type: "ball", p, s, ball });
  }

  for (const light of lights) {
    const s = ease((time - light.delay) / 0.32);
    if (s === 0) continue;
    const p = project(light.x, light.y, light.z);
    buckets[bucketIndex(p.depth)].objects.push({ type: "light", p, s, light });
  }

  for (const bucket of buckets) {
    // Barrens färger grupperas för effektivare ritning.
    for (let c = 0; c < needleColors.length; c++) {
      const lines = bucket.needles[c];
      if (!lines.length) continue;
      ctx.strokeStyle = needleColors[c];
      ctx.lineWidth = c < 2 ? 1.25 : 0.85;
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of lines) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();
    }

    bucket.objects.sort((a, b) => a.p.depth - b.p.depth);
    for (const obj of bucket.objects) {
      const { p, s } = obj;
      if (obj.type === "ball") {
        const size = obj.ball.radius * p.scale * s * 2.65;
        ctx.drawImage(ballSprites[obj.ball.color], p.x - size / 2, p.y - size / 2, size, size);
      } else {
        const pulse = 0.78 + 0.22 * Math.sin(time * 3 + obj.light.phase);
        const size = 21 * p.scale * s * pulse;
        ctx.globalAlpha = 0.76 + 0.24 * pulse;
        ctx.drawImage(lightSprite, p.x - size / 2, p.y - size / 2, size, size);
        ctx.globalAlpha = 1;
      }
    }
  }
}

// 5. Guldstjärnan på toppen -------------------------------------------

function drawStar(time) {
  const s = ease((time - GROW_TIME) / 0.95);
  if (s === 0) return;

  const p = project(0, TREE_HEIGHT + 22, 0);
  const radius = 23 * s * p.scale;
  const points = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 === 0 ? radius : radius * 0.43;
    points.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(0.07 * Math.sin(time * 1.6));
  ctx.shadowColor = "#ffd45f";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  points.forEach((v, i) => i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y));
  ctx.closePath();
  ctx.fillStyle = "#ffda79";
  ctx.fill();
  ctx.shadowBlur = 0;

  // Små trianglar ger en fasetterad metallisk yta.
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.closePath();
    ctx.fillStyle = ["#fff1af", "#d99b25", "#ffd16a", "#a76b13"][i % 4];
    ctx.fill();
  }
  ctx.beginPath();
  points.forEach((v, i) => i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y));
  ctx.closePath();
  ctx.strokeStyle = "#fff0a5";
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();
}

// 6. Animationsloopen --------------------------------------------------

let time = 0;
let lastTimestamp = null;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let paused = reduceMotion;
if (paused) time = GROW_TIME + 1.2;
let frameId = null;

function drawFrame() {
  drawBackground();
  drawSnow(time, false);
  drawTree(time, time * 0.27);
  drawStar(time);
  drawSnow(time, true);
}

function animate(timestamp) {
  frameId = null;
  if (paused) return;

  if (lastTimestamp !== null) {
    time += Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  }
  lastTimestamp = timestamp;

  drawFrame();

  // Anropa funktionen igen inför nästa bildruta.
  frameId = requestAnimationFrame(animate);
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  drawFrame();
}

function setPaused(value) {
  paused = value;
  pauseButton.textContent = paused ? "Fortsätt" : "Pausa";
  pauseButton.setAttribute("aria-pressed", String(paused));
  if (frameId !== null) cancelAnimationFrame(frameId);
  frameId = null;
  lastTimestamp = null;
  if (!paused) frameId = requestAnimationFrame(animate);
}

restartButton.addEventListener("click", () => {
  time = 0;
  setPaused(false);
  drawFrame();
});

pauseButton.addEventListener("click", () => setPaused(!paused));
window.addEventListener("resize", resizeCanvas);

resizeCanvas();
setPaused(paused);
