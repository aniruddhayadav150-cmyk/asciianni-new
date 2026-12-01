(() => {
  'use strict';

  const canvas = document.getElementById('wallpaper');
  const ctx = canvas.getContext('2d', { alpha: false });
  const data = window.PORTRAIT_DATA;
  const ramp = data?.ramp || ' .,:;-~=+*!?#%@08&$';
  const mouse = { x: 0.5, y: 0.45, active: false };
  let width = 0;
  let height = 0;
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  function render(time) {
    if (!data || !Array.isArray(data.cells)) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#fff';
      ctx.font = '16px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Portrait data could not be loaded', canvas.width / 2, canvas.height / 2);
      return;
    }

    const cols = data.cols || 220;
    const rows = data.rows || 92;
    const sourceRatio = (data.srcW || 1024) / (data.srcH || 576);
    const scale = Math.min(width / (data.srcW || 1024), height / (data.srcH || 576));
    const drawW = (data.srcW || 1024) * scale;
    const drawH = (data.srcH || 576) * scale;
    const left = (width - drawW) / 2;
    const top = (height - drawH) / 2;
    const cellW = drawW / cols;
    const cellH = drawH / rows;
    const fontSize = Math.max(4, cellH * 1.08);
    const t = time * 0.001;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    ctx.font = `500 ${fontSize}px Menlo, Monaco, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Subtle, periodic blink; eye cells are encoded in portrait-data.js.
    const blinkPhase = (t % 5.2);
    const blink = blinkPhase > 4.92 ? Math.sin(((blinkPhase - 4.92) / 0.28) * Math.PI) : 0;
    const gazeX = mouse.active ? (mouse.x - 0.5) * 0.22 : Math.sin(t * 0.45) * 0.025;
    const gazeY = mouse.active ? (mouse.y - 0.45) * 0.12 : Math.sin(t * 0.7) * 0.012;

    for (const cell of data.cells) {
      const [c, r, charIndex, baseLum, region, hairWeight, strand, zone, eyeU, eyeV] = cell;
      let x = left + (c + 0.5) * cellW;
      let y = top + (r + 0.5) * cellH;
      let lum = baseLum;

      // Hair regions flow in softly moving, strand-coherent waves.
      if (region === 1) {
        const phase = t * (0.75 + zone * 0.035) + strand * 0.62 + zone * 1.7;
        const movement = Math.sin(phase + r * 0.045) * (hairWeight / 100) * Math.min(7, drawW * 0.007);
        x += movement;
        y += Math.cos(phase * 0.7 + r * 0.025) * (hairWeight / 100) * 1.4;
        lum += Math.sin(t * 1.5 + strand * 0.8 + r * 0.08) * 10 * (hairWeight / 100);
      } else if (region === 3 || region === 4) {
        // Track the pointer subtly and close the eye during the blink.
        const u = eyeU / 100;
        const v = eyeV / 100;
        const pupil = Math.hypot(u - gazeX, v - gazeY) < 0.34;
        lum = blink > 0.65 ? Math.min(lum, 68) : (pupil ? Math.min(lum, 28) : lum);
      } else if (region === 5) {
        lum += Math.sin(t * 2.2) * 18;
      } else if (region === 2 || region === 6 || region === 7) {
        lum += Math.sin(t * 0.8 + r * 0.06) * 2.2;
      }

      if (mouse.active) {
        const dx = x - mouse.x;
        const dy = y - mouse.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 55 && distance > 1) {
          const push = (1 - distance / 55) * 4;
          x += (dx / distance) * push;
          y += (dy / distance) * push;
        }
      }

      lum = Math.max(0, Math.min(255, lum));
      const idx = Math.max(0, Math.min(ramp.length - 1, charIndex));
      ctx.fillStyle = `rgb(${lum},${lum},${Math.min(255, lum + 5)})`;
      ctx.fillText(ramp[idx], x, y);
    }

    requestAnimationFrame(render);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', event => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
    mouse.active = true;
  });
  window.addEventListener('pointerleave', () => { mouse.active = false; });

  resize();
  requestAnimationFrame(render);
})();
