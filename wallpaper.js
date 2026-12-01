(() => {
  'use strict';

  const canvas = document.getElementById('wallpaper');
  const ctx = canvas.getContext('2d', { alpha: false });
  const ramp = ' .,:;-~=+*!?#%@08&$';
  const image = new Image();
  const pointer = { x: -10000, y: -10000, active: false };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
  }

  function movePointer(event) {
    const source = event.touches ? event.touches[0] : event;
    if (!source) return;
    pointer.x = source.clientX;
    pointer.y = source.clientY;
    pointer.active = true;
  }

  function draw(time) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, viewportWidth, viewportHeight);

    if (!image.naturalWidth || !image.naturalHeight) {
      requestAnimationFrame(draw);
      return;
    }

    const aspect = image.naturalWidth / image.naturalHeight;

    let portraitHeight = viewportHeight;
    let portraitWidth = portraitHeight * aspect;
    const widthLimit = viewportWidth < 700
      ? viewportWidth
      : viewportWidth * 0.42;

    if (portraitWidth > widthLimit) {
      portraitWidth = widthLimit;
      portraitHeight = portraitWidth / aspect;
    }

    const left = (viewportWidth - portraitWidth) / 2;
    const top = (viewportHeight - portraitHeight) / 2;

    const rows = viewportWidth < 700 ? 140 : 92;
    const cols = Math.max(40, Math.round(rows * aspect));

    const sample = document.createElement('canvas');
    sample.width = cols;
    sample.height = rows;

    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });
    sampleCtx.drawImage(image, 0, 0, cols, rows);
    const pixels = sampleCtx.getImageData(0, 0, cols, rows).data;

    const cellWidth = portraitWidth / cols;
    const cellHeight = portraitHeight / rows;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `500 ${Math.max(4, cellHeight * 1.08)}px Menlo, Monaco, Consolas, monospace`;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const offset = (row * cols + col) * 4;
        const luminance =
          0.299 * pixels[offset] +
          0.587 * pixels[offset + 1] +
          0.114 * pixels[offset + 2];

        if (luminance < 8) continue;

        const shimmer = Math.sin(time * 0.0018 + col * 0.20 + row * 0.08) * 3;
        const light = Math.max(0, Math.min(255, luminance + shimmer));
        const rampIndex = Math.max(0, Math.min(ramp.length - 1,
          Math.floor(Math.pow(light / 255, 0.9) * (ramp.length - 1))));

        let x = left + (col + 0.5) * cellWidth;
        let y = top + (row + 0.5) * cellHeight;

        if (pointer.active) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const distance = Math.hypot(dx, dy);
          const radius = Math.min(95, viewportWidth * 0.08);

          if (distance > 0.1 && distance < radius) {
            const force = (1 - distance / radius) * 16;
            x += dx / distance * force;
            y += dy / distance * force;
          }
        }

        ctx.fillStyle = `rgb(${light},${light},${Math.min(255, light + 5)})`;
        ctx.fillText(ramp[rampIndex], x, y);
      }
    }

    requestAnimationFrame(draw);
  }

  image.onload = () => requestAnimationFrame(draw);
  image.onerror = () => {
    ctx.fillStyle = '#888';
    ctx.font = '18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Portrait image not found', innerWidth / 2, innerHeight / 2);
  };
  image.src = 'portrait.webp?v=202612021835';

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', movePointer, { passive: true });
  window.addEventListener('pointerleave', () => { pointer.active = false; });
  window.addEventListener('touchmove', movePointer, { passive: true });
  window.addEventListener('touchend', () => { pointer.active = false; });

  resize();
})();
