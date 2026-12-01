(() => {
  'use strict';

  const canvas = document.getElementById('wallpaper');
  const ctx = canvas.getContext('2d', { alpha: false });
  const DATA = window.PORTRAIT_DATA;
  const ramp = DATA?.ramp || ' .,:;-~=+*!?#%@08&$';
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
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#888';
      ctx.font = '18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Portrait image not found', innerWidth / 2, innerHeight / 2);
    };
    image.src = 'portrait-converted.webp';
  }

  function draw(time) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, innerWidth, innerHeight);

    if (!image || !image.complete) {
      requestAnimationFrame(draw);
      return;
    }

    const cols = DATA?.cols || 220;
    const rows = DATA?.rows || 92;
    const scale = Math.max(innerWidth / image.width, innerHeight / image.height);
    const dw = image.width * scale;
    const dh = image.height * scale;
    const ox = (innerWidth - dw) / 2;
    const oy = (innerHeight - dh) / 2;

    const off = document.createElement('canvas');
    off.width = cols;
    off.height = rows;
    const offCtx = off.getContext('2d', { willReadFrequently: true });
    offCtx.drawImage(image, 0, 0, cols, rows);
    const pixels = offCtx.getImageData(0, 0, cols, rows).data;

    const fontSize = Math.max(5.5, Math.min(innerWidth / cols, innerHeight / rows) * 1.45);
    ctx.font = `500 ${fontSize}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const p = (y * cols + x) * 4;
        const lum = (pixels[p] + pixels[p + 1] + pixels[p + 2]) / 3;
        if (lum < 12) continue;

        let sx = ox + ((x + 0.5) / cols) * dw;
        let sy = oy + ((y + 0.5) / rows) * dh;

        if (mouse.active) {
          const dx = sx - mouse.x;
          const dy = sy - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 75 && dist > 1) {
            const force = (1 - dist / 75) * 8;
            sx += dx / dist * force;
            sy += dy / dist * force;
          }
        }

        const shimmer = Math.sin(time * 0.002 + x * 0.22 + y * 0.17) * 5;
        const v = Math.max(0, Math.min(255, lum + shimmer));
        const idx = Math.floor(Math.pow(v / 255, 0.9) * (ramp.length - 1));
        ctx.fillStyle = `rgb(${v},${v},${Math.min(255, v + 4)})`;
        ctx.fillText(ramp[idx], sx, sy);
      }
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
  });
  window.addEventListener('pointerleave', () => { mouse.active = false; });

  resize();
  loadImage();
})();
