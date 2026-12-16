(() => {
  const canvas = document.querySelector('.terrain');
  const hero = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Keep the grid on its own layer so only the lights redraw while idle.
  const lights = canvas.cloneNode(false);
  lights.style.mixBlendMode = 'screen';
  canvas.after(lights);
  const sparkles = lights.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, strength: 0, target: 0 };
  const rows = [];
  const stars = [];
  let width, height, radius, frame;
  let visible = false;
  let lightFrame = 0;
  let lastDraw = 0;
  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  const light = glow.getContext('2d');
  const gradient = light.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#ccffff');
  gradient.addColorStop(.1, '#44dcffab');
  gradient.addColorStop(.32, '#008bff42');
  gradient.addColorStop(1, '#007bff00');
  light.fillStyle = gradient;
  light.fillRect(0, 0, 64, 64);

  const glint = document.createElement('canvas');
  glint.width = glint.height = 96;
  const brush = glint.getContext('2d');
  brush.drawImage(glow, 0, 0, 96, 96);
  brush.translate(48, 48);
  brush.fillStyle = '#e0ffff';
  brush.beginPath();
  for (let i = 0; i < 4; i++) {
    brush.lineTo(0, -31);
    brush.bezierCurveTo(1.5, -2, 2, -1.5, 31, 0);
    brush.rotate(Math.PI / 2);
  }
  brush.fill();

  function twinkle(now) {
    lightFrame = requestAnimationFrame(twinkle);
    if (now - lastDraw < 1000 / 30) return;
    lastDraw = now;
    sparkles.clearRect(0, 0, width, height);
    for (const row of rows) {
      for (const point of row.values()) {
        const wave = .5 + .5 * Math.cos(now * point.speed + point.phase);
        const pulse = wave ** 13;
        if (pulse < .01) continue;
        const radius = (3 + 21 * point.scale) * (.48 + .52 * pulse);
        sparkles.globalAlpha = pulse * point.depthFade;
        sparkles.drawImage(glint, point.x - radius, point.drawY - radius, radius * 2, radius * 2);
      }
    }
  }

  function syncLights() {
    if (visible && !document.hidden && !reduced.matches) {
      if (!lightFrame) lightFrame = requestAnimationFrame(twinkle);
    } else {
      cancelAnimationFrame(lightFrame);
      lightFrame = 0;
      sparkles.clearRect(0, 0, width, height);
    }
  }

  function layout() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = lights.width = Math.round(width * ratio);
    canvas.height = lights.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    sparkles.setTransform(ratio, 0, 0, ratio, 0, 0);
    const small = width <= 760;
    const depth = height * (small ? .51 : 1);
    const spacing = depth * .31;
    radius = Math.min(155, width * .26);
    rows.length = 0;
    stars.length = 0;

    // Staggered rows shrink with distance. Join each vertex to the two
    // nearest vertices in the preceding row to form the diamond mesh.
    for (let row = 0; row < 44; row++) {
      const scale = 1 / (1 + row * .095);
      const pitch = spacing * scale;
      const origin = width * .69 + (row % 2) * pitch / 2;
      const alpha = Math.min(1, (44 - row) / 16);
      const points = new Map();
      const start = Math.floor(-origin / pitch) - 2;
      const end = Math.ceil((width - origin) / pitch) + 2;
      for (let col = start; col <= end; col++) {
        const x = origin + col * pitch;
        const u = (x - width * .69) / depth;
        const swell = Math.sin(6.1 * u + row * .37) * .064
                    + Math.cos(3.5 * u - row * .29) * .074
                    + Math.sin(10 * u + row * .15) * .022;
        const y = height - depth + depth * (.07 + 1.15 * scale + swell * (.33 + scale * .30));
        const shimmer = .74 + .26 * Math.sin(col * 59 + row * 17);
        points.set(col, {
          x, y, scale, alpha: alpha * shimmer, drawY: y, heat: 0,
          depthFade: alpha, phase: Math.random() * 2 * Math.PI,
          speed: 2 * Math.PI / (2800 + Math.random() * 3400)
        });
      }
      rows.push(points);
    }
    for (let i = 0; i < width * height / 1950; i++) {
      stars.push({ x: Math.random() * width, y: Math.random() * height,
        size: .35 + Math.random() ** 4 * 1.25, alpha: .15 + Math.random() * .62 });
    }
    render();
  }

  function connect(a, b) {
    if (!b || Math.max(a.x, b.x) < 0 || Math.min(a.x, b.x) > width) return;
    const heat = (a.heat + b.heat) / 2;
    const intensity = a.alpha * (.27 + a.scale * .63) + heat * .4;
    ctx.beginPath();
    ctx.moveTo(a.x, a.drawY);
    ctx.lineTo(b.x, b.drawY);
    ctx.strokeStyle = '#087bff';
    ctx.globalAlpha = intensity * .22;
    ctx.lineWidth = 1 + a.scale * 5;
    ctx.stroke();
    ctx.strokeStyle = heat > .25 ? '#8cffff' : '#38ceff';
    ctx.globalAlpha = Math.min(1, intensity);
    ctx.lineWidth = .5 + a.scale * 1.35 + heat;
    ctx.stroke();
  }

  function render() {
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#abe5ff';
    for (const star of stars) {
      ctx.globalAlpha = star.alpha;
      const r = star.size;
      ctx.drawImage(glow, star.x - r * 5, star.y - r * 5, r * 10, r * 10);
      ctx.fillRect(star.x - r / 2, star.y - r / 2, r, r);
    }
    if (pointer.strength) {
      ctx.globalAlpha = .42 * pointer.strength;
      ctx.drawImage(glow, pointer.x - radius, pointer.y - radius, radius * 2, radius * 2);
    }
    for (const [index, row] of rows.entries()) {
      const near = rows[index - 1];
      for (const [col, p] of row) {
        const distance = Math.hypot(p.x - pointer.x, p.y - pointer.y);
        const falloff = Math.max(0, 1 - distance / radius);
        p.heat = pointer.strength * falloff * falloff * (3 - 2 * falloff);
        p.drawY = p.y - (reduced.matches ? 0 : 16 * p.heat);
        if (near) {
          connect(p, near.get(col));
          connect(p, near.get(col + (index % 2 ? 1 : -1)));
        }
        const size = .46 + 1.7 * p.scale + 1.6 * p.heat;
        const halo = size * 6;
        ctx.globalAlpha = Math.min(1, p.alpha * (.55 + p.scale * .78) + p.heat);
        ctx.drawImage(glow, p.x - halo, p.drawY - halo, halo * 2, halo * 2);
        ctx.beginPath();
        ctx.arc(p.x, p.drawY, size, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }

  function update() {
    frame = 0;
    const change = pointer.target - pointer.strength;
    if (reduced.matches || Math.abs(change) < .015) {
      pointer.strength = pointer.target;
    } else {
      pointer.strength += change * .22;
      frame = requestAnimationFrame(update);
    }
    render();
  }

  function queueUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const bounds = hero.getBoundingClientRect();
    pointer.x = event.clientX - bounds.left;
    pointer.y = event.clientY - bounds.top;
    pointer.target = 1;
    queueUpdate();
  });
  function clearHover() {
    pointer.target = 0;
    queueUpdate();
  }
  hero.addEventListener('pointerleave', clearHover);
  hero.addEventListener('pointercancel', clearHover);
  window.addEventListener('blur', clearHover);
  reduced.addEventListener('change', queueUpdate);
  reduced.addEventListener('change', syncLights);
  document.addEventListener('visibilitychange', syncLights);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncLights();
  }).observe(canvas);
  new ResizeObserver(layout).observe(hero);
})();
