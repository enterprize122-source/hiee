import * as THREE from "three";

function makeCanvas(size = 512) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return [c, c.getContext("2d")];
}

export function createCobbleStoneTextures() {
  const [c, ctx] = makeCanvas(512);
  const [bc, bctx] = makeCanvas(512);

  ctx.fillStyle = "#bfa7b2";
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = "#404040";
  bctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 8;
  const h = 512 / rows;
  const w = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (w * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * w + offset;
      const y = r * h;
      const shade = 205 + Math.floor(Math.random() * 28);
      const warm = Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${shade}, ${shade - 10 - warm}, ${shade - 4})`;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 8);
      ctx.fill();

      bctx.fillStyle = `rgb(${180 + Math.floor(Math.random() * 50)}, 180, 180)`;
      bctx.beginPath();
      bctx.roundRect(x + 3, y + 3, w - 6, h - 6, 8);
      bctx.fill();
    }
  }

  // Subtle surface grain
  for (let i = 0; i < 3200; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(60,40,60,0.06)";
    ctx.fillRect(gx, gy, 2, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 6);
  return { map, bumpMap };
}

export function createAshlarStoneTextures() {
  const [c, ctx] = makeCanvas(512);
  const [bc, bctx] = makeCanvas(512);

  ctx.fillStyle = "#b59da8";
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = "#353535";
  bctx.fillRect(0, 0, 512, 512);

  const rows = 6;
  const cols = 4;
  const h = 512 / rows;
  const w = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (w * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * w + offset;
      const y = r * h;
      const v = 215 + Math.floor(Math.random() * 22);
      ctx.fillStyle = `rgb(${v}, ${v - 14}, ${v - 6})`;
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      bctx.fillStyle = "#dcdcdc";
      bctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 3);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 3);
  return { map, bumpMap };
}

export function createWoodTextures() {
  const [c, ctx] = makeCanvas(512);
  const [bc, bctx] = makeCanvas(512);

  ctx.fillStyle = "#6e4733";
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = "#707070";
  bctx.fillRect(0, 0, 512, 512);

  const planks = 6;
  const ph = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    const tone = 100 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${tone + 26}, ${tone - 12}, ${tone - 32})`;
    ctx.fillRect(0, y + 2, 512, ph - 4);

    // Wood grain streaks
    for (let g = 0; g < 45; g++) {
      const gy = y + 4 + Math.random() * (ph - 8);
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(40,20,10,0.16)" : "rgba(210,165,120,0.1)";
      ctx.fillRect(0, gy, 512, 1.5);
      bctx.fillStyle = Math.random() > 0.5 ? "#9a9a9a" : "#555555";
      bctx.fillRect(0, gy, 512, 1.5);
    }
    bctx.fillStyle = "#222222";
    bctx.fillRect(0, y, 512, 3);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  return { map, bumpMap };
}

export function createMeadowGrassTexture() {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = "#4d7c4f";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shades = ["#5d8f56", "#6ea263", "#406a42", "#7ab06a", "#567d46"];
    ctx.fillStyle = shades[i % shades.length];
    ctx.fillRect(x, y, 2, 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createClockDialTexture() {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = "#211636";
  ctx.beginPath();
  ctx.arc(256, 256, 250, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#ffd479";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 172, 0, Math.PI * 2);
  ctx.stroke();

  const numerals = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  ctx.fillStyle = "#ffe5a3";
  ctx.font = "bold 32px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  numerals.forEach((num, idx) => {
    const a = (idx / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(num, 256 + Math.cos(a) * 198, 256 + Math.sin(a) * 198);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftCloudSpriteTexture() {
  const [c, ctx] = makeCanvas(256);
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  g.addColorStop(0, "rgba(255, 244, 246, 0.92)");
  g.addColorStop(0.42, "rgba(255, 226, 234, 0.62)");
  g.addColorStop(0.75, "rgba(244, 198, 218, 0.22)");
  g.addColorStop(1, "rgba(244, 198, 218, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
