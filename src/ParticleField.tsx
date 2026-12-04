import { useEffect, useRef } from "react";

type ParticleFieldProps = {
  activeSection: number;
};

type Point = {
  x: number;
  y: number;
};

type AnchorMetrics = {
  centerX: number;
  centerY: number;
  size: number;
};

type SampleFunction = (progress: number, index: number) => Point;

type VectorPrimitive = {
  weight: number;
  sample: SampleFunction;
};

type Particle = {
  baseX: number;
  baseY: number;
  displayX: number;
  displayY: number;
  startX: number;
  startY: number;
  localX: number;
  localY: number;
  transitionStart: number;
  transitionDelay: number;
  duration: number;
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

const artSelectors = [
  '[data-particle-art="home"]',
  '[data-particle-art="education"]',
  '[data-particle-art="work"]',
  '[data-particle-art="projects"]',
  '[data-particle-art="memory"]',
] as const;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const mix = (start: number, end: number, progress: number) =>
  start + (end - start) * progress;

const easeInOutCubic = (progress: number) =>
  progress < 0.5
    ? 4 * progress * progress * progress
    : 1 - Math.pow(-2 * progress + 2, 3) / 2;

const seeded = (index: number, salt: number) => {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

const rotatePoint = (
  point: Point,
  centerX: number,
  centerY: number,
  rotation: number,
): Point => {
  const cosine = Math.cos(rotation);
  const sine = Math.sin(rotation);
  const offsetX = point.x - centerX;
  const offsetY = point.y - centerY;

  return {
    x: centerX + offsetX * cosine - offsetY * sine,
    y: centerY + offsetX * sine + offsetY * cosine,
  };
};

const ellipse = (
  centerX: number,
  centerY: number,
  radiusX: number,
  radiusY: number,
  rotation = 0,
): SampleFunction =>
  (progress) =>
    rotatePoint(
      {
        x: centerX + Math.cos(progress * TAU) * radiusX,
        y: centerY + Math.sin(progress * TAU) * radiusY,
      },
      centerX,
      centerY,
      rotation,
    );

const dashedEllipse = (
  centerX: number,
  centerY: number,
  radiusX: number,
  radiusY: number,
  dashCount: number,
  dutyCycle: number,
): SampleFunction =>
  (progress) => {
    const dashProgress = progress * dashCount;
    const dashIndex = Math.floor(dashProgress);
    const localProgress = dashProgress - dashIndex;
    const angle =
      ((dashIndex + localProgress * dutyCycle) / dashCount) * TAU;

    return {
      x: centerX + Math.cos(angle) * radiusX,
      y: centerY + Math.sin(angle) * radiusY,
    };
  };

const line = (
  startX: number,
  startY: number,
  endX: number,
  endY: number,
): SampleFunction =>
  (progress) => ({
    x: mix(startX, endX, progress),
    y: mix(startY, endY, progress),
  });

const disk = (
  centerX: number,
  centerY: number,
  radius: number,
): SampleFunction =>
  (progress, index) => {
    const distance = Math.sqrt(progress) * radius;
    const angle = seeded(index, 17) * TAU;

    return {
      x: centerX + Math.cos(angle) * distance,
      y: centerY + Math.sin(angle) * distance,
    };
  };

const roundedRect = (
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  radius: number,
  rotation = 0,
): SampleFunction => {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  const left = centerX - width / 2;
  const right = centerX + width / 2;
  const top = centerY - height / 2;
  const bottom = centerY + height / 2;
  const horizontalLength = Math.max(0, width - safeRadius * 2);
  const verticalLength = Math.max(0, height - safeRadius * 2);
  const arcLength = (Math.PI / 2) * safeRadius;
  const perimeter =
    horizontalLength * 2 + verticalLength * 2 + arcLength * 4;

  return (progress) => {
    let distance = clamp(progress, 0, 0.999999) * perimeter;
    let point: Point;

    if (distance <= horizontalLength) {
      point = { x: left + safeRadius + distance, y: top };
    } else {
      distance -= horizontalLength;

      if (distance <= arcLength) {
        const angle = -Math.PI / 2 + distance / safeRadius;
        point = {
          x: right - safeRadius + Math.cos(angle) * safeRadius,
          y: top + safeRadius + Math.sin(angle) * safeRadius,
        };
      } else {
        distance -= arcLength;

        if (distance <= verticalLength) {
          point = { x: right, y: top + safeRadius + distance };
        } else {
          distance -= verticalLength;

          if (distance <= arcLength) {
            const angle = distance / safeRadius;
            point = {
              x: right - safeRadius + Math.cos(angle) * safeRadius,
              y: bottom - safeRadius + Math.sin(angle) * safeRadius,
            };
          } else {
            distance -= arcLength;

            if (distance <= horizontalLength) {
              point = { x: right - safeRadius - distance, y: bottom };
            } else {
              distance -= horizontalLength;

              if (distance <= arcLength) {
                const angle = Math.PI / 2 + distance / safeRadius;
                point = {
                  x: left + safeRadius + Math.cos(angle) * safeRadius,
                  y: bottom - safeRadius + Math.sin(angle) * safeRadius,
                };
              } else {
                distance -= arcLength;

                if (distance <= verticalLength) {
                  point = { x: left, y: bottom - safeRadius - distance };
                } else {
                  distance -= verticalLength;
                  const angle = Math.PI + distance / safeRadius;
                  point = {
                    x: left + safeRadius + Math.cos(angle) * safeRadius,
                    y: top + safeRadius + Math.sin(angle) * safeRadius,
                  };
                }
              }
            }
          }
        }
      }
    }

    return rotatePoint(point, centerX, centerY, rotation);
  };
};

const starOutline = (
  outerRadius: number,
  innerRadius: number,
): VectorPrimitive[] => {
  const points = Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? outerRadius : innerRadius;
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;

    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    };
  });

  return points.map((point, index) => {
    const nextPoint = points[(index + 1) % points.length];

    return {
      weight: 10,
      sample: line(point.x, point.y, nextPoint.x, nextPoint.y),
    };
  });
};

const shapeTemplates: Record<number, VectorPrimitive[]> = {
  0: [
    { weight: 22, sample: ellipse(0, 0, 0.44, 0.44) },
    { weight: 11, sample: ellipse(0, 0, 0.29, 0.29) },
    { weight: 47, sample: disk(0, 0, 0.15) },
    { weight: 2, sample: ellipse(0, -0.48, 0.027, 0.027) },
    { weight: 3, sample: ellipse(0.41, 0.22, 0.045, 0.045) },
    { weight: 2, sample: ellipse(-0.39, 0.35, 0.022, 0.022) },
  ],
  1: [
    {
      weight: 17,
      sample: roundedRect(0, 0, 0.74, 0.8, 0.15, -0.087),
    },
    { weight: 5, sample: line(-0.17, -0.31, -0.21, 0.32) },
    {
      weight: 12,
      sample: roundedRect(-0.05, -0.2, 0.56, 0.13, 0.06, -0.087),
    },
    {
      weight: 10,
      sample: roundedRect(-0.07, 0, 0.44, 0.13, 0.06, -0.087),
    },
    {
      weight: 13,
      sample: roundedRect(-0.03, 0.2, 0.62, 0.13, 0.06, -0.087),
    },
    { weight: 3, sample: ellipse(0.3, -0.29, 0.04, 0.04) },
    { weight: 2, sample: ellipse(-0.32, 0.36, 0.024, 0.024) },
  ],
  2: [
    {
      weight: 15,
      sample: roundedRect(0, 0.02, 0.43, 0.43, 0.085),
    },
    { weight: 3, sample: line(-0.13, -0.15, -0.13, 0.19) },
    { weight: 3, sample: line(0, -0.15, 0, 0.19) },
    { weight: 3, sample: line(0.13, -0.15, 0.13, 0.19) },
    { weight: 3, sample: line(-0.18, -0.1, 0.18, -0.1) },
    { weight: 3, sample: line(-0.18, 0.04, 0.18, 0.04) },
    { weight: 3, sample: line(-0.18, 0.18, 0.18, 0.18) },
    { weight: 14, sample: disk(0, 0.02, 0.07) },
    { weight: 7, sample: ellipse(-0.35, 0.13, 0.085, 0.085) },
    { weight: 7, sample: ellipse(0.36, -0.16, 0.085, 0.085) },
    { weight: 5, sample: line(-0.28, 0.11, -0.16, 0.06) },
    { weight: 5, sample: line(0.16, 0, 0.29, -0.12) },
    { weight: 3, sample: line(-0.1, 0.23, -0.27, 0.34) },
  ],
  3: [
    {
      weight: 17,
      sample: dashedEllipse(0, 0, 0.44, 0.44, 9, 0.56),
    },
    { weight: 7, sample: ellipse(0, 0, 0.16, 0.16) },
    { weight: 18, sample: disk(0, 0, 0.085) },
    {
      weight: 11,
      sample: roundedRect(-0.27, -0.29, 0.4, 0.17, 0.065),
    },
    {
      weight: 11,
      sample: roundedRect(0.27, 0.29, 0.4, 0.17, 0.065),
    },
    { weight: 4, sample: line(-0.1, -0.19, -0.025, -0.06) },
    { weight: 4, sample: line(0.1, 0.19, 0.025, 0.06) },
    { weight: 2, sample: ellipse(0.34, -0.31, 0.028, 0.028) },
  ],
  4: starOutline(0.46, 0.19),
};

const sampleShape = (section: number, count: number): Point[] => {
  const primitives = shapeTemplates[section] ?? shapeTemplates[0];
  const totalWeight = primitives.reduce(
    (total, primitive) => total + primitive.weight,
    0,
  );
  const points: Point[] = [];
  let remaining = count;
  let sampleIndex = 0;

  primitives.forEach((primitive, primitiveIndex) => {
    const isLast = primitiveIndex === primitives.length - 1;
    const amount = isLast
      ? remaining
      : Math.min(
          remaining,
          Math.max(1, Math.round((count * primitive.weight) / totalWeight)),
        );

    for (let index = 0; index < amount; index += 1) {
      points.push(
        primitive.sample((index + 0.5) / Math.max(1, amount), sampleIndex),
      );
      sampleIndex += 1;
    }

    remaining -= amount;
  });

  for (let index = points.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(
      seeded(index + 1, section + 37) * (index + 1),
    );
    [points[index], points[swapIndex]] = [points[swapIndex], points[index]];
  }

  return points;
};

const getFallbackAnchor = (
  width: number,
  height: number,
  section: number,
): AnchorMetrics => {
  if (section === 4) {
    return {
      centerX: width / 2 - 470,
      centerY: height / 2,
      size: Math.min(width, height) * 0.72,
    };
  }

  const desktop = width >= 900;
  const artOnRight = section === 0 || section === 2;

  return {
    centerX: desktop
      ? width * (artOnRight ? 0.74 : 0.26)
      : width * 0.5,
    centerY: desktop ? height * 0.5 : height * 0.34,
    size: Math.min(width, height) * (desktop ? 0.48 : 0.38),
  };
};

function ParticleField({ activeSection }: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeSectionRef = useRef(activeSection);
  const morphRef = useRef<(section: number) => void>(() => undefined);

  useEffect(() => {
    activeSectionRef.current = activeSection;
    morphRef.current(activeSection);
  }, [activeSection]);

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
    const artElements = artSelectors.map((selector) =>
      document.querySelector<HTMLElement>(selector),
    );
    const particles: Particle[] = [];
    const pointer = {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
    };

    let width = window.innerWidth;
    let height = window.innerHeight;
    let frameId: number | null = null;
    let reduceMotion = motionPreference.matches;
    let sectionTransitionStart = 0;

    const getParticleCount = () => {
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

    const getAnchorMetrics = (section: number): AnchorMetrics => {
      if (section === 4) {
        return {
          centerX: width / 2 - 470,
          centerY: height / 2,
          size: Math.min(width, height) * 0.72,
        };
      }

      const element = artElements[section];
      const bounds = element?.getBoundingClientRect();
      const isHome = section === 0;
      const horizontalOffset = isHome
        ? -50
        : section === 1
          ? -75
          : section === 2
            ? 50
            : 0;
      const scale = isHome ? 1.2 : 1;

      if (bounds && bounds.width > 0 && bounds.height > 0) {
        return {
          centerX: bounds.left + bounds.width / 2 + horizontalOffset,
          centerY: bounds.top + bounds.height / 2,
          size: Math.min(bounds.width, bounds.height) * 0.94 * scale * 2,
        };
      }

      const fallback = getFallbackAnchor(width, height, section);

      return {
        ...fallback,
        centerX: fallback.centerX + horizontalOffset,
        size: fallback.size * scale * 2,
      };
    };

    const buildParticle = (index: number): Particle => {
      const looseParticle = seeded(index, 12) > 0.88;

      return {
        baseX: 0,
        baseY: 0,
        displayX: 0,
        displayY: 0,
        startX: 0,
        startY: 0,
        localX: 0,
        localY: 0,
        transitionStart: 0,
        transitionDelay: 0,
        duration: 1,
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
      };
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
    };

    const morphToSection = (
      section: number,
      now = performance.now(),
      immediate = reduceMotion,
    ) => {
      const particleCount = getParticleCount();
      const previousCount = particles.length;
      const nextPoints = sampleShape(section, particleCount);
      const anchor = getAnchorMetrics(section);
      sectionTransitionStart = now;

      while (particles.length < particleCount) {
        particles.push(buildParticle(particles.length));
      }

      particles.length = particleCount;

      particles.forEach((particle, index) => {
        const nextPoint = nextPoints[index];
        const targetX = anchor.centerX + nextPoint.x * anchor.size;
        const targetY = anchor.centerY + nextPoint.y * anchor.size;
        const beginsFromTarget = immediate || index >= previousCount;

        if (beginsFromTarget) {
          particle.baseX = targetX;
          particle.baseY = targetY;
          particle.displayX = targetX;
          particle.displayY = targetY;
        }

        particle.startX = beginsFromTarget ? targetX : particle.displayX;
        particle.startY = beginsFromTarget ? targetY : particle.displayY;
        particle.localX = nextPoint.x;
        particle.localY = nextPoint.y;
        particle.transitionStart = now;
        particle.transitionDelay = immediate
          ? 0
          : seeded(index, section + 51) * 240;
        particle.duration = immediate
          ? 1
          : 980 + seeded(index, section + 61) * 360;
      });
    };

    const draw = (now: number, animate: boolean) => {
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = "lighter";

      pointer.x += (pointer.targetX - pointer.x) * 0.035;
      pointer.y += (pointer.targetY - pointer.y) * 0.035;

      const section = activeSectionRef.current;
      const anchor = getAnchorMetrics(section);
      const rotationStrength = animate
        ? easeInOutCubic(
            clamp((now - sectionTransitionStart) / 1500, 0, 1),
          )
        : 0;
      const yaw = pointer.x * MAX_YAW * rotationStrength;
      const pitch = pointer.y * MAX_PITCH * rotationStrength;
      const cosineYaw = Math.cos(yaw);
      const sineYaw = Math.sin(yaw);
      const cosinePitch = Math.cos(pitch);
      const sinePitch = Math.sin(pitch);

      particles.forEach((particle) => {
        const elapsed =
          now - particle.transitionStart - particle.transitionDelay;
        const progress = animate
          ? clamp(elapsed / particle.duration, 0, 1)
          : 1;
        const easedProgress = easeInOutCubic(progress);
        const targetX = anchor.centerX + particle.localX * anchor.size;
        const targetY = anchor.centerY + particle.localY * anchor.size;

        particle.baseX = mix(particle.startX, targetX, easedProgress);
        particle.baseY = mix(particle.startY, targetY, easedProgress);

        const driftX = animate
          ? Math.sin(now * particle.speed + particle.phase) *
            particle.drift
          : 0;
        const driftY = animate
          ? Math.cos(now * particle.speed * 0.82 + particle.phase) *
            particle.drift *
            0.72
          : 0;
        const parallaxX = pointer.x * 4.5 * particle.depth;
        const parallaxY = pointer.y * 3 * particle.depth;
        const breathWave =
          (Math.sin(now * particle.breathSpeed + particle.breathPhase) + 1) /
          2;
        const breathFactor = animate
          ? 1 + (0.25 + breathWave * 4.75 - 1) * easedProgress
          : 1;
        const brightnessLayerCount = Math.max(1, Math.ceil(breathFactor));
        const layerAlpha = clamp(
          particle.alpha * (breathFactor / brightnessLayerCount),
          0,
          1,
        );
        const unrotatedX = particle.baseX + driftX + parallaxX;
        const unrotatedY = particle.baseY + driftY + parallaxY;
        const relativeX = unrotatedX - anchor.centerX;
        const relativeY = unrotatedY - anchor.centerY;
        const yawedX = relativeX * cosineYaw;
        const yawedDepth = -relativeX * sineYaw;
        const pitchedY =
          relativeY * cosinePitch - yawedDepth * sinePitch;
        const pitchedDepth =
          relativeY * sinePitch + yawedDepth * cosinePitch;
        const perspective = clamp(
          1 + (pitchedDepth / anchor.size) * 0.42,
          0.75,
          1.25,
        );
        const drawX = anchor.centerX + yawedX * perspective;
        const drawY = anchor.centerY + pitchedY * perspective;

        particle.displayX = drawX;
        particle.displayY = drawY;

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

    const handleResize = () => {
      resizeCanvas();
      morphToSection(activeSectionRef.current, performance.now(), reduceMotion);

      if (reduceMotion) {
        draw(performance.now(), false);
      } else {
        startAnimation();
      }
    };

    const handleScroll = () => {
      if (reduceMotion) {
        draw(performance.now(), false);
      } else {
        startAnimation();
      }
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
        pointer.targetX = 0;
        pointer.targetY = 0;
        morphToSection(activeSectionRef.current, performance.now(), true);
        draw(performance.now(), false);
        return;
      }

      startAnimation();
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
    morphToSection(activeSectionRef.current, performance.now(), true);
    morphRef.current = (section) => {
      morphToSection(section);

      if (reduceMotion) {
        draw(performance.now(), false);
      } else {
        startAnimation();
      }
    };

    if (reduceMotion) {
      draw(performance.now(), false);
    } else {
      startAnimation();
    }

    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerleave", handlePointerLeave);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    motionPreference.addEventListener("change", handleMotionPreference);

    return () => {
      morphRef.current = () => undefined;

      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }

      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      motionPreference.removeEventListener("change", handleMotionPreference);
    };
  }, []);

  return <canvas ref={canvasRef} className="particle-field" aria-hidden="true" />;
}

export default ParticleField;
