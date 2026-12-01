(() => {
  'use strict';

  const canvas = document.getElementById('wallpaper');
  const ctx = canvas.getContext('2d', { alpha: false });
  const data = window.PORTRAIT_DATA;
  const ramp = data?.ramp || ' .,:;-~=+*!?#%@08&$';
  const mouse = { x: -9999, y: -9999, active: false };

  let image = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';
  }

  function loadImage() {
    image = new Image();
    image.onload = () => requestAnimationFrame(draw);
    image.onerror = () => {
      ctx.fillStyle = '#888';
      ctx.font = '18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Portrait image not found', innerWidth / 2, innerHeight / 2);
    };
    image.src = 'portrait.webp?v=202612011850';
  }

  function draw(time) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, innerWidth, innerHeight);

    if (!image?.complete || !image.naturalWidth) {
      requestAnimationFrame(draw);
      return;
    }

    const cols = data?.cols || 220;
    const rows = data?.rows || 92;
    const sourceW = data?.srcW || image.naturalWidth;
    const sourceH = data?.srcH || image.naturalHeight;

    const scale = Math.min(innerWidth / sourceW, innerHeight / sourceH);
    const drawW = sourceW * scale;
    const drawH = sourceH * scale;
    const left = (innerWidth - drawW) / 2;
    const top = (innerHeight - drawH) / 2;
    const cellW = drawW / cols;
    const cellH = drawH / rows;

    const sample = document.createElement('canvas');
    sample.width = cols;
    sample.height = rows;
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });

    const cover = Math.max(cols / image.naturalWidth, rows / image.naturalHeight);
    const sw = image.naturalWidth * cover;
    const sh = image.naturalHeight * cover;
    sampleCtx.drawImage(image, (cols - sw) / 2, (rows - sh) / 2, sw, sh);
    const pixels = sampleCtx.getImageData(0, 0, cols, rows).data;

    ctx.font = `500 ${Math.max(4, cellH * 1.08)}px Menlo, Monaco, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const t = time * 0.001;
    const blinkPhase = t % 5.2;
    const blink = blinkPhase > 4.92 ? Math.sin(((blinkPhase - 4.92) / 0.28) * Math.PI) : 0;

    for (const cell of data?.cells || []) {
      const [col, row, oldIndex, oldLum, region, hairWeight, strand, zone, eyeU, eyeV] = cell;

      const p = (row * cols + col) * 4;
      const lum = 0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2];
      if (lum < 8) continue;

      let x = left + (col + 0.5) * cellW;
      let y = top + (row + 0.5) * cellH;

      if (region === 1) {
        const phase = t * (0.75 + zone * 0.035) + strand * 0.62 + zone * 1.7;
        x += Math.sin(phase + row * 0.045) * (hairWeight / 100) * Math.min(7, drawW * 0.007);
        y += Math.cos(phase * 0.7 + row * 0.025) * (hairWeight / 100) * 1.4;
      } else if (region === 3 || region === 4) {
        if (blink > 0.65) continue;
      }

      if (mouse.active) {
        const dx = x - mouse.x;
        const dy = y - mouse.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 55 && distance > 1) {
          const force = (1 - distance / 55) * 4;
          x += dx / distance * force;
          y += dy / distance * force;
        }
      }

      const light = Math.max(0, Math.min(255, lum + Math.sin(t * 1.5 + col * 0.2 + row * 0.08) * 4));
      const charIndex = Math.max(0, Math.min(ramp.length - 1, Math.floor(Math.pow(light / 255, 0.9) * (ramp.length - 1))));
      ctx.fillStyle = `rgb(${light},${light},${Math.min(255, light + 5)})`;
      ctx.fillText(ramp[charIndex], x, y);
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', event => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
    mouse.active = true;
  });
  window.addEventListener('pointerleave', () => { mouse.active = false; });

  resize();
  loadImage();
})();
