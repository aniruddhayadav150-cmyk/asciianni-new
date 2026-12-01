(() => {
  'strict';

  const canvas = document.getElementById('wallpaper');
  const ctx = canvas.getContext('2d', { alpha: false });
  const ramp = ' .,:;-~=+*!?#%@08&$';
  let image;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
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

    // Keep the portrait's true aspect ratio. On desktop it is nearly full-height,
    // matching the reference, and on mobile it fits the screen instead of stretching.
    const ratio = image.naturalWidth / image.naturalHeight;
    const maxWidth = width < 700 ? width : width * 0.42;
    let drawH = height;
    let drawW = drawH * ratio;

    if (drawW > maxWidth) {
      drawW = maxWidth;
      drawH = drawW / ratio;
    }

    const left = (width - drawW) / 2;
    const top = (height - drawH) / 2;

    const rows = width < 700 ? 140 : 92;
    const cols = Math.max(40, Math.round(rows * ratio));

    const sample = document.createElement('canvas');
    sample.width = cols;
    sample.height = rows;
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });
    sampleCtx.drawImage(image, 0, 0, cols, rows);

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

        const x = left + (col + 0.5) * cellW;
        const y = top + (row + 0.5) * cellH;
        const shimmer = Math.sin(time * 0.0018 + col * 0.20 + row * 0.08) * 3;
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
  image.src = 'portrait.webp?v=202612021730';

  addEventListener('resize', resize);
  resize();
})();
