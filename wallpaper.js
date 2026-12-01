(() => {
  'use strict';

  const canvas = document.getElementById('wallpaper');
  const ctx = canvas.getContext('2d', { alpha: false });
  const ramp = ' .,:;-~=+*!?#%@08&$';
  const pointer = { x: 0, y: 0, active: false };
  const image = new Image();

  let particles = [];
  let lastWidth = 0;
  let lastHeight = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssWidth = window.innerWidth;
    const cssHeight = window.innerHeight;

    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;

    lastWidth = cssWidth;
    lastHeight = cssHeight;
  }

  function buildParticles() {
    if (!image.naturalWidth || !image.naturalHeight) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = image.naturalWidth / image.naturalHeight;

    let drawHeight = height;
    let drawWidth = drawHeight * aspect;
    const maxWidth = width < 700 ? width : width * 0.42;

    if (drawWidth > maxWidth) {
      drawWidth = maxWidth;
      drawHeight = drawWidth / aspect;
    }

    const left = (width - drawWidth) / 2;
    const top = (height - drawHeight) / 2;
    const rows = width < 700 ? 140 : 92;
    const cols = Math.max(40, Math.round(rows * aspect));

    const sample = document.createElement('canvas');
    sample.width = cols;
    sample.height = rows;
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });
    sampleCtx.drawImage(image, 0, 0, cols, rows);

    const pixels = sampleCtx.getImageData(0, 0, cols, rows).data;
    const cellWidth = drawWidth / cols;
    const cellHeight = drawHeight / rows;

    particles = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const index = (row * cols + col) * 4;
        const luminance =
          0.299 * pixels[index] +
          0.587 * pixels[index + 1] +
          0.114 * pixels[index + 2];

        if (luminance < 8) continue;

        const originX = left + (col + 0.5) * cellWidth;
        const originY = top + (row + 0.5) * cellHeight;

        particles.push({
          ox: originX,
          oy: originY,
          x: originX,
          y: originY,
          vx: 0,
          vy: 0,
          luminance,
          col,
          row
        });
      }
    }
  }

  function draw(time) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);

    if (width !== lastWidth || height !== lastHeight) {
      resize();
      buildParticles();
    }

    const radius = width < 700 ? 55 : 78;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const particle of particles) {
      if (pointer.active) {
        const dx = particle.x - pointer.x;
        const dy = particle.y - pointer.y;
        const distance = Math.hypot(dx, dy);

        if (distance > 0.1 && distance < radius) {
          const force = (1 - distance / radius) * 2.8;
          particle.vx += (dx / distance) * force;
          particle.vy += (dy / distance) * force;
        }
      }

      particle.vx += (particle.ox - particle.x) * 0.12;
      particle.vy += (particle.oy - particle.y) * 0.12;
      particle.vx *= 0.72;
      particle.vy *= 0.72;
      particle.x += particle.vx;
      particle.y += particle.vy;

      const shimmer = Math.sin(time * 0.0018 + particle.col * 0.20 + particle.row * 0.08) * 3;
      const light = Math.max(0, Math.min(255, particle.luminance + shimmer));
      const index = Math.max(0, Math.min(ramp.length - 1,
        Math.floor(Math.pow(light / 255, 0.9) * (ramp.length - 1))));

      const fontSize = height / (width < 700 ? 140 : 92) * 1.08;
      ctx.font = `500 ${Math.max(4, fontSize)}px Menlo, Monaco, Consolas, monospace`;
      ctx.fillStyle = `rgb(${light},${light},${Math.min(255, light + 5)})`;
      ctx.fillText(ramp[index], particle.x, particle.y);
    }

    requestAnimationFrame(draw);
  }

  function updatePointer(event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', updatePointer, { passive: true });
  window.addEventListener('pointerleave', () => { pointer.active = false; });
  window.addEventListener('touchmove', event => {
    if (event.touches[0]) updatePointer(event.touches[0]);
  }, { passive: true });
  window.addEventListener('touchend', () => { pointer.active = false; });

  image.onload = () => {
    resize();
    buildParticles();
    requestAnimationFrame(draw);
  };
  image.onerror = () => {
    ctx.fillStyle = '#888';
    ctx.font = '18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Portrait image not found', innerWidth / 2, innerHeight / 2);
  };
  image.src = 'portrait.webp?v=202612021845';

  resize();
})();
