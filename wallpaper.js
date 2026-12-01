(() => {
  'use strict';

  const canvas = document.getElementById('wallpaper');
  const ctx = canvas.getContext('2d', { alpha: false });
  const ramp = ' .,:;-~=+*!?#%@08&$';

  const mouse = { x: -9999, y: -9999, active: false };
  let image = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
  }

  function loadImage() {
    image = new Image();
    image.onload = () => requestAnimationFrame(draw);
    image.onerror = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#888';
      ctx.font = '18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Portrait image not found', canvas.width / 2, canvas.height / 2);
    };
    // Cache-busting prevents an old portrait from remaining in the browser.
    image.src = 'portrait.webp?v=202612011813';
  }

  function draw(time) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const width = window.innerWidth;
    const height = window.innerHeight;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);

    if (!image || !image.complete || !image.naturalWidth) {
      requestAnimationFrame(draw);
      return;
    }

    const cols = width < 700 ? 100 : 220;
    const rows = width < 700 ? 170 : 92;

    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    const offsetX = (width - drawWidth) / 2;
    const offsetY = (height - drawHeight) / 2;

    const sample = document.createElement('canvas');
    sample.width = cols;
    sample.height = rows;
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });

    // Fill then cover-crop the portrait exactly like a full-screen wallpaper.
    sampleCtx.fillStyle = '#000';
    sampleCtx.fillRect(0, 0, cols, rows);
    const sampleScale = Math.max(cols / image.naturalWidth, rows / image.naturalHeight);
    const sw = image.naturalWidth * sampleScale;
    const sh = image.naturalHeight * sampleScale;
    sampleCtx.drawImage(image, (cols - sw) / 2, (rows - sh) / 2, sw, sh);

    const pixels = sampleCtx.getImageData(0, 0, cols, rows).data;
    const cellWidth = width / cols;
    const cellHeight = height / rows;
    const fontSize = Math.max(4, Math.min(cellWidth, cellHeight) * 1.15);

    ctx.font = `500 ${fontSize}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const pixelIndex = (row * cols + col) * 4;
        let red = pixels[pixelIndex];
        let green = pixels[pixelIndex + 1];
        let blue = pixels[pixelIndex + 2];

        const luminance = 0.299 * red + 0.587 * green + 0.114 * blue;
        if (luminance < 8) continue;

        let x = col * cellWidth + cellWidth / 2;
        let y = row * cellHeight + cellHeight / 2;

        const shimmer = Math.sin(time * 0.0018 + col * 0.23 + row * 0.16) * 4;
        let light = Math.max(0, Math.min(255, luminance + shimmer));

        if (mouse.active) {
          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const distance = Math.hypot(dx, dy);
          if (distance < 70 && distance > 1) {
            const force = (1 - distance / 70) * 7;
            x += dx / distance * force;
            y += dy / distance * force;
          }
        }

        const rampIndex = Math.floor(Math.pow(light / 255, 0.9) * (ramp.length - 1));
        ctx.fillStyle = `rgb(${light},${light},${Math.min(255, light + 5)})`;
        ctx.fillText(ramp[rampIndex], x, y);
      }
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
