import * as THREE from 'three';

function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export interface ProceduralTexturePack {
  walnutMap: THREE.CanvasTexture;
  walnutBump: THREE.CanvasTexture;
  tileLightMap: THREE.CanvasTexture;
  tileDarkMap: THREE.CanvasTexture;
  tileBump: THREE.CanvasTexture;
  obsidianMap: THREE.CanvasTexture;
  obsidianTileMap: THREE.CanvasTexture;
  themedTileMap: THREE.CanvasTexture;
  jungleFrameMap: THREE.CanvasTexture;
  iceFrameMap: THREE.CanvasTexture;
  lavaFrameMap: THREE.CanvasTexture;
  galaxyFrameMap: THREE.CanvasTexture;
  shadowDiscMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeWalnutTexture(seed: number, isBump: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(seed);

  if (isBump) {
    ctx.fillStyle = '#808080';
  } else {
    ctx.fillStyle = '#4a2f1d';
  }
  ctx.fillRect(0, 0, size, size);

  // Flowing wood grain streaks
  for (let i = 0; i < 240; i++) {
    const yBase = rand() * size;
    const amp = 3 + rand() * 9;
    const freq = 0.008 + rand() * 0.015;
    const phase = rand() * Math.PI * 2;
    const lineW = 1 + rand() * 4.5;

    if (isBump) {
      const lum = Math.floor(95 + rand() * 75);
      ctx.strokeStyle = `rgba(${lum},${lum},${lum},0.35)`;
    } else {
      const dark = rand() > 0.45;
      ctx.strokeStyle = dark
        ? `rgba(38, 22, 13, ${0.18 + rand() * 0.25})`
        : `rgba(116, 76, 47, ${0.14 + rand() * 0.22})`;
    }
    ctx.lineWidth = lineW;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const y = yBase + Math.sin(x * freq + phase) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Subtle fine wood pores
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 4 + rand() * 14;
    ctx.fillStyle = isBump ? 'rgba(40,40,40,0.2)' : 'rgba(25,14,8,0.18)';
    ctx.fillRect(x, y, len, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  if (!isBump) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

function makeStoneTileTexture(
  baseHex: string,
  veinDark: string,
  veinLight: string,
  seed: number,
  isBump: boolean,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(seed);

  ctx.fillStyle = isBump ? '#888888' : baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle mottling patches
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 22;
    ctx.fillStyle =
      i % 2 === 0
        ? isBump
          ? 'rgba(165,165,165,0.06)'
          : veinLight
        : isBump
          ? 'rgba(95,95,95,0.06)'
          : veinDark;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine mineral veins
  for (let i = 0; i < 10; i++) {
    ctx.strokeStyle = isBump ? 'rgba(60,60,60,0.12)' : veinDark;
    ctx.lineWidth = 0.8 + rand() * 1.4;
    ctx.beginPath();
    let x = rand() * size;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < size) {
      x += (rand() - 0.5) * 28;
      y += 14 + rand() * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (!isBump) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

function makeBrushedObsidianTexture(seed: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(seed);

  ctx.fillStyle = '#1b1f27';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const y = rand() * size;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright
      ? `rgba(110, 128, 152, ${0.03 + rand() * 0.05})`
      : `rgba(8, 10, 14, ${0.06 + rand() * 0.08})`;
    ctx.fillRect(0, y, size, 1 + rand() * 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRadialShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

function makeThemedFrameTexture(
  baseHex: string,
  streakA: string,
  streakB: string,
  specks: string | null,
  seed: number,
  isEmber: boolean = false,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Organic layered veins / strata
  for (let i = 0; i < 65; i++) {
    const yBase = rand() * size;
    ctx.strokeStyle = i % 2 === 0 ? streakA : streakB;
    ctx.lineWidth = isEmber ? 1.2 + rand() * 2.5 : 1.5 + rand() * 5;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const y = yBase + Math.sin(x * 0.03 + i) * (isEmber ? 12 : 6);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Optional crystal / starlight specks
  if (specks) {
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = specks;
      const r = 0.6 + rand() * 1.4;
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createProceduralTexturePack(maxAnisotropy: number): ProceduralTexturePack {
  const walnutMap = makeWalnutTexture(101, false);
  const walnutBump = makeWalnutTexture(101, true);
  const tileLightMap = makeStoneTileTexture(
    '#e4d8c5',
    'rgba(160, 138, 110, 0.07)',
    'rgba(255, 250, 240, 0.08)',
    202,
    false,
  );
  const tileDarkMap = makeStoneTileTexture(
    '#cbbba3',
    'rgba(128, 108, 84, 0.08)',
    'rgba(248, 236, 218, 0.07)',
    303,
    false,
  );
  const tileBump = makeStoneTileTexture(
    '#808080',
    'rgba(60, 60, 60, 0.08)',
    'rgba(180, 180, 180, 0.08)',
    404,
    true,
  );
  const obsidianMap = makeBrushedObsidianTexture(505);
  const obsidianTileMap = makeStoneTileTexture(
    '#28303c',
    'rgba(14, 18, 26, 0.14)',
    'rgba(96, 116, 146, 0.07)',
    606,
    false,
  );
  const themedTileMap = makeStoneTileTexture(
    '#f2f2f2',
    'rgba(180, 180, 180, 0.10)',
    'rgba(255, 255, 255, 0.14)',
    607,
    false,
  );
  const jungleFrameMap = makeThemedFrameTexture(
    '#233726',
    'rgba(64, 108, 62, 0.25)',
    'rgba(18, 30, 19, 0.32)',
    'rgba(134, 189, 104, 0.14)',
    707,
  );
  const iceFrameMap = makeThemedFrameTexture(
    '#1f3a52',
    'rgba(125, 211, 252, 0.20)',
    'rgba(224, 242, 254, 0.14)',
    'rgba(255, 255, 255, 0.26)',
    808,
  );
  const lavaFrameMap = makeThemedFrameTexture(
    '#231615',
    'rgba(234, 88, 12, 0.32)',
    'rgba(153, 27, 27, 0.24)',
    'rgba(251, 146, 60, 0.22)',
    909,
    true,
  );
  const galaxyFrameMap = makeThemedFrameTexture(
    '#15142d',
    'rgba(99, 102, 241, 0.20)',
    'rgba(168, 85, 247, 0.16)',
    'rgba(248, 250, 252, 0.45)',
    1010,
  );
  const shadowDiscMap = makeRadialShadowTexture();

  const all = [
    walnutMap,
    walnutBump,
    tileLightMap,
    tileDarkMap,
    tileBump,
    obsidianMap,
    obsidianTileMap,
    themedTileMap,
    jungleFrameMap,
    iceFrameMap,
    lavaFrameMap,
    galaxyFrameMap,
    shadowDiscMap,
  ];
  for (const t of all) {
    t.anisotropy = maxAnisotropy;
    t.needsUpdate = true;
  }

  return {
    walnutMap,
    walnutBump,
    tileLightMap,
    tileDarkMap,
    tileBump,
    obsidianMap,
    obsidianTileMap,
    themedTileMap,
    jungleFrameMap,
    iceFrameMap,
    lavaFrameMap,
    galaxyFrameMap,
    shadowDiscMap,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
