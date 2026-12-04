import { useEffect, useRef } from "react";

type Point = {
  x: number;
  y: number;
};

type Particle = Point & {
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  breathPhase: number;
  breathSpeed: number;
  drift: number;
  depth: number;
  color: string;
  glow: boolean;
};

const TAU = Math.PI * 2;
const MAX_YAW = (45 * Math.PI) / 180;
const MAX_PITCH = (30 * Math.PI) / 180;
const particleColors = [
  "rgba(126, 247, 255, 0.98)",
  "rgba(28, 225, 255, 0.98)",
  "rgba(68, 124, 255, 0.96)",
  "rgba(184, 96, 255, 0.94)",
] as const;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const seeded = (index: number, salt: number) => {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

const getParticleCount = (width: number) => {
  if (width < 600) {
    return 231;
  }

  if (width < 900) {
    return 297;
  }

  if (width < 1280) {
    return 363;
  }

  return 462;
};

const sampleStar = (count: number): Point[] => {
  const vertices = Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? 0.46 : 0.19;
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;

    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    };
  });

  return Array.from({ length: count }, (_, index) => {
    const progress = (index / count) * vertices.length;
    const segmentIndex = Math.floor(progress) % vertices.length;
    const localProgress = progress - Math.floor(progress);
    const start = vertices[segmentIndex];
    const end = vertices[(segmentIndex + 1) % vertices.length];

    return {
      x: start.x + (end.x - start.x) * localProgress,
      y: start.y + (end.y - start.y) * localProgress,
    };
  });
};

function StarParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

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
    const particles: Particle[] = [];
    let width = 0;
    let height = 0;
    let frameId: number | null = null;
    let reduceMotion = motionPreference.matches;
    let startedAt = performance.now();

    const buildParticles = () => {
      const count = getParticleCount(width);
      const points = sampleStar(count);

      particles.length = 0;
      points.forEach((point, index) => {
        const looseParticle = seeded(index, 12) > 0.88;

        particles.push({
          ...point,
          size: 0.72 + seeded(index, 5) * 1.35,
          alpha: 0.55 + seeded(index, 6) * 0.45,
          phase: seeded(index, 7) * TAU,
          speed: 0.0004 + seeded(index, 8) * 0.00055,
          breathPhase: seeded(index, 14) * TAU,
          breathSpeed: TAU / (2800 + seeded(index, 15) * 2800),
          drift: looseParticle
            ? 2.4 + seeded(index, 9) * 2.4
            : 0.35 + seeded(index, 9) * 0.9,
          depth: 0.2 + seeded(index, 10) * 0.8,
          color: particleColors[index % particleColors.length],
          glow: seeded(index, 13) > 0.82,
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

    const draw = (now: number, animate: boolean) => {
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = "lighter";
      pointer.x += (pointer.targetX - pointer.x) * 0.035;
      pointer.y += (pointer.targetY - pointer.y) * 0.035;

      const anchor = {
        centerX: width / 2 - 470,
        centerY: height / 2,
        size: Math.min(width, height) * 0.72,
      };
      const transitionProgress = animate
        ? clamp((now - startedAt) / 1500, 0, 1)
        : 0;
      const easedTransition =
        transitionProgress < 0.5
          ? 4 * transitionProgress * transitionProgress * transitionProgress
          : 1 - Math.pow(-2 * transitionProgress + 2, 3) / 2;
      const yaw = pointer.x * MAX_YAW * easedTransition;
      const pitch = pointer.y * MAX_PITCH * easedTransition;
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
            0.72
          : 0;
        const parallaxX = pointer.x * 4.5 * particle.depth;
        const parallaxY = pointer.y * 3 * particle.depth;
        const pointX =
          anchor.centerX + particle.x * anchor.size + driftX + parallaxX;
        const pointY =
          anchor.centerY + particle.y * anchor.size + driftY + parallaxY;
        const relativeX = pointX - anchor.centerX;
        const relativeY = pointY - anchor.centerY;
        const yawedX = relativeX * cosineYaw;
        const yawedDepth = -relativeX * sineYaw;
        const pitchedY = relativeY * cosinePitch - yawedDepth * sinePitch;
        const pitchedDepth = relativeY * sinePitch + yawedDepth * cosinePitch;
        const perspective = clamp(
          1 + (pitchedDepth / anchor.size) * 0.42,
          0.75,
          1.25,
        );
        const drawX = anchor.centerX + yawedX * perspective;
        const drawY = anchor.centerY + pitchedY * perspective;
        const breathWave =
          (Math.sin(now * particle.breathSpeed + particle.breathPhase) + 1) / 2;
        const breathFactor = animate ? 0.25 + breathWave * 4.75 : 1;
        const brightnessLayerCount = Math.max(1, Math.ceil(breathFactor));
        const layerAlpha = clamp(
          particle.alpha * (breathFactor / brightnessLayerCount),
          0,
          1,
        );

        context.fillStyle = particle.color;

        for (let layer = 0; layer < brightnessLayerCount; layer += 1) {
          if (particle.glow) {
            context.globalAlpha = layerAlpha * 0.75;
            context.beginPath();
            context.arc(drawX, drawY, particle.size * 3.4, 0, TAU);
            context.fill();
          }

          context.globalAlpha = layerAlpha;
          context.beginPath();
          context.arc(drawX, drawY, particle.size, 0, TAU);
          context.fill();
        }
      });

      context.globalAlpha = 1;
      context.globalCompositeOperation = "source-over";
    };

    const renderFrame = (now: number) => {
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

    const handlePointerMove = (event: PointerEvent) => {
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
    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerleave", handlePointerLeave);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    motionPreference.addEventListener("change", handleMotionPreference);

    return () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }

      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      motionPreference.removeEventListener("change", handleMotionPreference);
    };
  }, []);

  return <canvas ref={canvasRef} className="particle-field" aria-hidden="true" />;
}

export default StarParticleField;
