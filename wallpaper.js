(() => {
  'use strict';

  const canvas = document.getElementById('wallpaper');
  const ctx = canvas.getContext('2d', { alpha: false });
  const ramp = ' .,:;-~=+*!?#%@08&$';
  const mouse = { x: -9999, y: -9999, active: false };
  let image;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    canvas.style.width = `${innerWidth}px`;
    canvas.style.height = `${innerHeight}px`;
  }

  function draw(time) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const width = innerWidth;
    const height = innerHeight;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);

    if (!image?.naturalWidth) {
      requestAnimationFrame(draw);
      return;
    }

    // Match the reference: portrait is full-height and kept in the center.
    const imageRatio = image.naturalWidth / image.naturalHeight;
    let drawH = height;
    let drawW = drawH * imageRatio;

    if (drawW > width * 0.58) {
      drawW = width * 0.58;
      drawH = drawW / imageRatio;
    }

    const left = (width - drawW) / 2;
    const top = (height - drawH) / 2;

    const cols = width < 700 ? 110 : 220;
    const rows = width < 700 ? 150 : 92;

    const sample = document.createElement('canvas');
    sample.width = cols;
    sample.height = rows;
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });

    const fit = Math.max(cols / image.naturalWidth, rows / image.naturalHeight);
    const sw = image.naturalWidth * fit;
    const sh = image.naturalHeight * fit;
    sampleCtx.drawImage(image, (cols - sw) / 2, (rows - sh) / 2, sw, sh);

    const pixels = sampleCtx.getImageData(0, 0, cols, rows).data;
    const cellW = drawW / cols;
    const cellH = drawH / rows;

    ctx.font = `500 ${Math.max(4, cellH * 1.08)}px Menlo, Monaco, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const p = (row * cols + col) * 4;
        const lum = 0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2];
        if (lum < 8) continue;

        let x = left + (col + 0.5) * cellW;
        let y = top + (row + 0.5) * cellH;

        if (mouse.active) {
          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const distance = Math.hypot(dx, dy);
          if (distance < 65 && distance > 1) {
            const force = (1 - distance / 65) * 5;
            x += dx / distance * force;
            y += dy / distance * force;
          }
        }

        const shimmer = Math.sin(time * 0.0018 + col * 0.20 + row * 0.08) * 4;
        const light = Math.max(0, Math.min(255, lum + shimmer));
        const index = Math.max(0, Math.min(ramp.length - 1,
          Math.floor(Math.pow(light / 255, 0.9) * (ramp.length - 1))));

        ctx.fillStyle = `rgb(${light},${light},${Math.min(255, light + 5)})`;
        ctx.fillText(ramp[index], x, y);
      }
    }

    requestAnimationFrame(draw);
  }

  image = new Image();
  image.onload = () => requestAnimationFrame(draw);
  image.onerror = () => {
    ctx.fillStyle = '#888';
    ctx.font = '18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Portrait image not found', innerWidth / 2, innerHeight / 2);
  };
  image.src = 'portrait.webp?v=202612021635';

  addEventListener('resize', resize);
  addEventListener('pointermove', event => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
    mouse.active = true;
  });
  addEventListener('pointerleave', () => { mouse.active = false; });

  resize();
})();
