(() => {
  'use strict';

  const canvas = document.getElementById('wallpaper');
  const ctx = canvas.getContext('2d', { alpha: false });
  const ramp = ' .,:;-~=+*!?#%@08&$';
  const pointer = { x: 0, y: 0, active: false };
  const image = new Image();
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 699px), (pointer: coarse)').matches;
  const colorPalette = Array.from({ length: 256 }, (_, light) =>
    `rgb(${light},${light},${Math.min(255, light + 5)})`
  );

  let particles = [];
  let lastWidth = 0;
  let lastHeight = 0;
  let entranceStartedAt = 0;
  let lastFrameAt = 0;

  function pixelRatio() {
    return Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2);
  }

  function resize() {
    const dpr = pixelRatio();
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
    // Fewer particles on phones avoids thousands of costly text draws per frame.
    const rows = width < 700 ? 76 : 92;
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
        const imageX = (col + 0.5) / cols;
        const imageY = (row + 0.5) / rows;

        const leftLock = imageX > 0.27 && imageX < 0.55 && imageY > 0.12;
        const rightLock = imageX > 0.70 && imageX < 0.90 && imageY > 0.20;
        const hairWeight = leftLock
          ? Math.min(1, (imageY - 0.12) * 1.8)
          : rightLock ? Math.min(0.75, (imageY - 0.20) * 1.5) : 0;

        const leftEye = (
          Math.pow((imageX - 0.462) / 0.044, 2) +
          Math.pow((imageY - 0.350) / 0.018, 2)
        ) <= 1;
        const rightEye = (
          Math.pow((imageX - 0.675) / 0.047, 2) +
          Math.pow((imageY - 0.358) / 0.018, 2)
        ) <= 1;

        particles.push({
          ox: originX,
          oy: originY,
          x: originX,
          y: originY,
          vx: 0,
          vy: 0,
          luminance,
          col,
          row,
          imageX,
          imageY,
          hairWeight,
          eye: leftEye || rightEye,
          flowOffset: ((col * 37 + row * 19) % 47) / 47
        });
      }
    }
  }

  function blinkAmount(elapsed) {
    if (reduceMotion || elapsed < 2600) return 0;
    const phase = (elapsed - 2600) % 5400;
    const duration = 190;
    if (phase >= duration) return 0;
    return Math.sin((phase / duration) * Math.PI);
  }

  function draw(time) {
    // Cap phone rendering at ~30fps; desktop animation remains full-rate.
    if (isMobile && time - lastFrameAt < 32) {
      requestAnimationFrame(draw);
      return;
    }
    lastFrameAt = time;

    const dpr = pixelRatio();
    const width = window.innerWidth;
    const height = window.innerHeight;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);

    if (width !== lastWidth || height !== lastHeight) {
      resize();
      buildParticles();
    }

    const elapsed = entranceStartedAt ? time - entranceStartedAt : 0;
    const radius = width < 700 ? 55 : 78;
    const radiusSquared = radius * radius;
    const blink = blinkAmount(elapsed);
    const fontSize = height / (width < 700 ? 76 : 92) * 1.08;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `500 ${Math.max(4, fontSize)}px Menlo, Monaco, Consolas, monospace`;

    for (const particle of particles) {
      const fallStart = 180 + particle.imageY * 620 + particle.flowOffset * 170;
      const fallProgress = reduceMotion
        ? 1
        : Math.max(0, Math.min(1, (elapsed - fallStart) / 1050));
      const easedFall = 1 - Math.pow(1 - fallProgress, 3);

      const wind = reduceMotion ? 0 : Math.sin(time * 0.0015 + particle.row * 0.075 + particle.col * 0.025)
        * (width < 700 ? 1.15 : 2.1) * particle.hairWeight;
      const targetX = particle.ox + wind;
      const targetY = particle.oy;
      const startX = targetX + Math.sin(particle.flowOffset * Math.PI * 2) * 18;
      const startY = -Math.max(16, fontSize * 2);

      if (fallProgress < 1) {
        particle.x = startX + (targetX - startX) * easedFall;
        particle.y = startY + (targetY - startY) * easedFall;
        particle.vx = 0;
        particle.vy = 0;
      } else {
        if (pointer.active) {
          const dx = particle.x - pointer.x;
          const dy = particle.y - pointer.y;
          const distanceSquared = dx * dx + dy * dy;

          if (distanceSquared > 0.01 && distanceSquared < radiusSquared) {
            const distance = Math.sqrt(distanceSquared);
            const force = (1 - distance / radius) * 2.8;
            particle.vx += (dx / distance) * force;
            particle.vy += (dy / distance) * force;
          }
        }

        particle.vx += (targetX - particle.x) * 0.12;
        particle.vy += (targetY - particle.y) * 0.12;
        particle.vx *= 0.72;
        particle.vy *= 0.72;
        particle.x += particle.vx;
        particle.y += particle.vy;
      }

      const eyeLight = particle.eye ? 1 - blink * 0.72 : 1;
      const shimmer = Math.sin(time * 0.0018 + particle.col * 0.20 + particle.row * 0.08) * 3;
      const light = Math.max(0, Math.min(255, Math.round((particle.luminance + shimmer) * eyeLight)));
      const index = Math.max(0, Math.min(ramp.length - 1,
        Math.floor(Math.pow(light / 255, 0.9) * (ramp.length - 1))));

      ctx.fillStyle = colorPalette[light];
      ctx.fillText(ramp[index], particle.x, particle.y);
    }

    requestAnimationFrame(draw);
  }

  function updatePointer(event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
  }

  canvas.addEventListener('pointerdown', event => {
    updatePointer(event);
    if (event.pointerType === 'touch') canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', updatePointer, { passive: true });
  canvas.addEventListener('pointerup', () => { pointer.active = false; });
  canvas.addEventListener('pointercancel', () => { pointer.active = false; });
  canvas.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') pointer.active = false;
  });

  window.addEventListener('resize', () => {
    resize();
    buildParticles();
  });

  image.onload = () => {
    resize();
    buildParticles();
    entranceStartedAt = performance.now();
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
