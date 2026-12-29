import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTex(canvas: HTMLCanvasElement, anisotropy = 4, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createBrushedSteelTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#cfd6df';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 2) {
    const shade = 198 + Math.floor(Math.sin(y * 0.31) * 9 + (Math.random() - 0.5) * 14);
    ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 10})`;
    ctx.fillRect(0, y, 512, 2);
  }
  // Subtle panel bevel vignette
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, 'rgba(255,255,255,0.16)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.0)');
  g.addColorStop(1, 'rgba(15,23,42,0.14)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  return finalizeTex(c, anisotropy, true);
}

export function createSpecLabelTexture(refrigerant = 'R410A', anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = '#0c4a6e';
  ctx.fillRect(12, 12, 488, 52);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('HVAC PRO SERIES · INVERTER', 28, 47);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`REFRIGERANT: ${refrigerant}`, 28, 98);
  ctx.font = '20px monospace';
  ctx.fillText('VOLTAGE:     220-240V~ 50Hz', 28, 132);
  ctx.fillText('CAPACITY:    18,000 BTU/h', 28, 164);
  ctx.fillText('MAX PRESS:   4.2 MPa / 609 PSI', 28, 196);

  // Warning strip
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(28, 212, 456, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('DISCONNECT POWER BEFORE SERVICING', 108, 228);
  return finalizeTex(c, anisotropy, true);
}

export function createPcbTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = '#0d4f3c';
  ctx.fillRect(0, 0, 512, 384);

  // Copper traces
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 3;
  for (let i = 0; i < 28; i++) {
    const x1 = 20 + (i * 19) % 460;
    const y1 = 20 + (i * 29) % 330;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + 60, y1);
    ctx.lineTo(x1 + 85, y1 + (i % 2 === 0 ? 35 : -35));
    ctx.stroke();
  }

  // Gold pads
  ctx.fillStyle = '#eab308';
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.arc(36 + i * 28, 344, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Black IC chips
  const chips = [
    [55, 65, 95, 70, 'MCU-INV'],
    [220, 50, 120, 55, 'IPM-DRV'],
    [375, 160, 88, 60, 'PWR-IC'],
  ] as const;
  chips.forEach(([x, y, w, h, label]) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(label, x + 12, y + h / 2 + 5);
  });

  // Relays (blue boxes)
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(65, 200, 72, 62);
  ctx.fillRect(160, 200, 72, 62);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('RLY1', 80, 236);
  ctx.fillText('RLY2', 175, 236);

  // Heatsink stripes
  ctx.fillStyle = '#cbd5e1';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(370 + i * 11, 38, 6, 86);
  }
  return finalizeTex(c, anisotropy, true);
}

export function createCondenserFinTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? '#d9a467' : '#a87d4a';
    ctx.fillRect(x, 0, 3, 512);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(x + 3, 0, 3, 512);
  }
  // Horizontal copper tube rows
  for (let y = 26; y < 512; y += 54) {
    const grad = ctx.createLinearGradient(0, y - 9, 0, y + 9);
    grad.addColorStop(0, '#9a3412');
    grad.addColorStop(0.45, '#f59e0b');
    grad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y - 6, 512, 12);
  }
  const tex = finalizeTex(c, anisotropy, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createFilterMeshTexture(dirty: boolean, anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = dirty ? '#47423c' : '#e2e8f0';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = dirty ? '#292524' : '#94a3b8';
  ctx.lineWidth = 2;
  for (let i = 0; i < 256; i += 10) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  if (dirty) {
    for (let i = 0; i < 220; i++) {
      ctx.fillStyle = `rgba(120, 113, 108, ${0.25 + Math.random() * 0.45})`;
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTex(c, anisotropy, true);
}

export function createIndoorDisplayTexture(tempC: number, powerOn: boolean, anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 88);
  if (powerOn) {
    ctx.fillStyle = tempC > 24 ? '#fb923c' : '#38bdf8';
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(tempC)}°C`, 128, 65);
    ctx.fillStyle = tempC > 24 ? '#ef4444' : '#22d3ee';
    ctx.beginPath();
    ctx.arc(224, 24, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('OFF', 128, 58);
  }
  return finalizeTex(c, anisotropy, true);
}

export function createConcreteTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#3f4756';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const v = 50 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgba(${v},${v + 5},${v + 12},0.35)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  const tex = finalizeTex(c, anisotropy, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 120);
  g.addColorStop(0, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return finalizeTex(c, 1, true);
}
