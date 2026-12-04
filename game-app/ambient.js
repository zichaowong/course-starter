(() => {
  "use strict";

  const canvas = document.querySelector("#ambientField");
  const anchorElement = document.querySelector(".ambient-emblem-anchor");
  const context = canvas?.getContext("2d");

  if (!canvas || !context || !anchorElement) {
    return;
  }

  const TAU = Math.PI * 2;
  const MAX_YAW = (42 * Math.PI) / 180;
  const MAX_PITCH = (28 * Math.PI) / 180;
  const colors = [
    "rgba(126, 247, 255, 0.96)",
    "rgba(28, 225, 255, 0.94)",
    "rgba(68, 124, 255, 0.92)",
    "rgba(184, 96, 255, 0.9)",
  ];
  const motionPreference = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
  const finePointer = window.matchMedia("(pointer: fine)");
  const pointer = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
  };
  const particles = [];
  let width = 0;
  let height = 0;
  let frameId = null;
  let reduceMotion = motionPreference.matches;
  let startedAt = performance.now();

  const clamp = (value, minimum, maximum) =>
    Math.min(maximum, Math.max(minimum, value));

  const seeded = (index, salt) => {
    const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
    return value - Math.floor(value);
  };

  const sampleCircle = (count, radius) =>
    Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * TAU + seeded(index, radius) * 0.025;
      const distance = radius + (seeded(index, radius + 4) - 0.5) * 0.012;

      return {
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
      };
    });

  const sampleSpoke = (count, angle) =>
    Array.from({ length: count }, (_, index) => {
      const progress = (index + 0.5) / count;
      const distance = 0.13 + progress * 0.31;
      const jitter = (seeded(index, angle * 10) - 0.5) * 0.01;

      return {
        x: Math.cos(angle) * distance + jitter,
        y: Math.sin(angle) * distance + jitter,
      };
    });

  const sampleDiamond = (count) => {
    const vertices = [
      { x: 0, y: -0.125 },
      { x: 0.125, y: 0 },
      { x: 0, y: 0.125 },
      { x: -0.125, y: 0 },
    ];

    return Array.from({ length: count }, (_, index) => {
      const progress = (index / count) * vertices.length;
      const segment = Math.floor(progress) % vertices.length;
      const local = progress - Math.floor(progress);
      const start = vertices[segment];
      const end = vertices[(segment + 1) % vertices.length];

      return {
        x: start.x + (end.x - start.x) * local,
        y: start.y + (end.y - start.y) * local,
      };
    });
  };

  const buildParticles = () => {
    const total = width < 720 ? 260 : 390;
    const points = [
      ...sampleCircle(Math.round(total * 0.34), 0.46),
      ...sampleCircle(Math.round(total * 0.16), 0.27),
      ...sampleSpoke(Math.round(total * 0.16), -Math.PI / 2),
      ...sampleSpoke(Math.round(total * 0.08), Math.PI / 2),
      ...sampleSpoke(Math.round(total * 0.07), 0),
      ...sampleDiamond(Math.round(total * 0.19)),
    ];

    particles.length = 0;
    points.forEach((point, index) => {
      const loose = seeded(index, 12) > 0.9;

      particles.push({
        baseX: point.x,
        baseY: point.y,
        size: 0.75 + seeded(index, 5) * 1.5,
        alpha: 0.5 + seeded(index, 6) * 0.45,
        phase: seeded(index, 7) * TAU,
        speed: 0.00035 + seeded(index, 8) * 0.0005,
        breathPhase: seeded(index, 14) * TAU,
        breathSpeed: TAU / (2800 + seeded(index, 15) * 2700),
        drift: loose ? 2.1 + seeded(index, 9) * 2 : 0.3 + seeded(index, 9) * 0.8,
        depth: 0.18 + seeded(index, 10) * 0.82,
        color: colors[index % colors.length],
        glow: seeded(index, 13) > 0.84,
      });
    });
  };

  const resizeCanvas = () => {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    buildParticles();
  };

  const getAnchor = () => {
    const bounds = anchorElement.getBoundingClientRect();

    if (bounds.width > 0 && bounds.height > 0) {
      return {
        centerX: bounds.left + bounds.width / 2,
        centerY: bounds.top + bounds.height / 2,
        size: Math.min(bounds.width, bounds.height) * 0.94,
      };
    }

    return {
      centerX: width * 0.22,
      centerY: height * 0.55,
      size: Math.min(width, height) * 0.58,
    };
  };

  const draw = (now, animate) => {
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = "lighter";
    pointer.x += (pointer.targetX - pointer.x) * 0.035;
    pointer.y += (pointer.targetY - pointer.y) * 0.035;

    const anchor = getAnchor();
    const reveal = animate ? clamp((now - startedAt) / 1500, 0, 1) : 0;
    const easedReveal =
      reveal < 0.5
        ? 4 * reveal * reveal * reveal
        : 1 - Math.pow(-2 * reveal + 2, 3) / 2;
    const yaw = pointer.x * MAX_YAW * easedReveal;
    const pitch = pointer.y * MAX_PITCH * easedReveal;
    const cosineYaw = Math.cos(yaw);
    const sineYaw = Math.sin(yaw);
    const cosinePitch = Math.cos(pitch);
    const sinePitch = Math.sin(pitch);

    particles.forEach((particle) => {
      const driftX = animate
        ? Math.sin(now * particle.speed + particle.phase) * particle.drift
        : 0;
      const driftY = animate
        ? Math.cos(now * particle.speed * 0.82 + particle.phase) *
          particle.drift *
          0.7
        : 0;
      const parallaxX = pointer.x * 4.2 * particle.depth;
      const parallaxY = pointer.y * 2.8 * particle.depth;
      const x =
        anchor.centerX +
        particle.baseX * anchor.size +
        driftX +
        parallaxX;
      const y =
        anchor.centerY +
        particle.baseY * anchor.size +
        driftY +
        parallaxY;
      const relativeX = x - anchor.centerX;
      const relativeY = y - anchor.centerY;
      const yawedX = relativeX * cosineYaw;
      const yawedDepth = -relativeX * sineYaw;
      const pitchedY = relativeY * cosinePitch - yawedDepth * sinePitch;
      const pitchedDepth = relativeY * sinePitch + yawedDepth * cosinePitch;
      const perspective = clamp(
        1 + (pitchedDepth / anchor.size) * 0.35,
        0.78,
        1.22,
      );
      const drawX = anchor.centerX + yawedX * perspective;
      const drawY = anchor.centerY + pitchedY * perspective;
      const breathWave =
        (Math.sin(now * particle.breathSpeed + particle.breathPhase) + 1) / 2;
      const breathFactor = animate ? 0.45 + breathWave * 3.2 : 1;
      const layers = Math.max(1, Math.ceil(breathFactor));
      const alpha = clamp(
        particle.alpha * (breathFactor / layers),
        0,
        1,
      );

      context.fillStyle = particle.color;

      for (let layer = 0; layer < layers; layer += 1) {
        if (particle.glow) {
          context.globalAlpha = alpha * 0.65;
          context.beginPath();
          context.arc(drawX, drawY, particle.size * 3.2, 0, TAU);
          context.fill();
        }

        context.globalAlpha = alpha;
        context.beginPath();
        context.arc(drawX, drawY, particle.size, 0, TAU);
        context.fill();
      }
    });

    context.globalAlpha = 1;
    context.globalCompositeOperation = "source-over";
  };

  const renderFrame = (now) => {
    frameId = null;

    if (document.hidden || reduceMotion) {
      return;
    }

    draw(now, true);
    frameId = window.requestAnimationFrame(renderFrame);
  };

  const startAnimation = () => {
    if (frameId === null && !document.hidden && !reduceMotion) {
      frameId = window.requestAnimationFrame(renderFrame);
    }
  };

  const handleResize = () => {
    resizeCanvas();
    startedAt = performance.now();

    if (reduceMotion) {
      draw(performance.now(), false);
    } else {
      startAnimation();
    }
  };

  const handlePointerMove = (event) => {
    if (!finePointer.matches || reduceMotion) {
      pointer.targetX = 0;
      pointer.targetY = 0;
      return;
    }

    pointer.targetX = (event.clientX / width - 0.5) * 2;
    pointer.targetY = (event.clientY / height - 0.5) * 2;
  };

  const handlePointerLeave = () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
  };

  const handleMotionPreference = () => {
    reduceMotion = motionPreference.matches;

    if (reduceMotion) {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }

      pointer.x = 0;
      pointer.y = 0;
      draw(performance.now(), false);
    } else {
      startedAt = performance.now();
      startAnimation();
    }
  };

  const handleVisibilityChange = () => {
    if (document.hidden) {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
      return;
    }

    if (reduceMotion) {
      draw(performance.now(), false);
    } else {
      startAnimation();
    }
  };

  resizeCanvas();
  startedAt = performance.now();

  if (reduceMotion) {
    draw(performance.now(), false);
  } else {
    startAnimation();
  }

  window.addEventListener("resize", handleResize);
  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  window.addEventListener("pointerleave", handlePointerLeave);
  document.addEventListener("visibilitychange", handleVisibilityChange);
  motionPreference.addEventListener("change", handleMotionPreference);
})();
