(() => {
  "use strict";

  const WORLD_WIDTH = 960;
  const WORLD_HEIGHT = 600;
  const DURATION = 60;
  const STARTING_LIVES = 3;
  const PLAYER_SPEED = 340;
  const PLAYER_RADIUS = 17;
  const MAX_PARTICLES = 90;

  const gameStage = document.querySelector("#gameStage");
  const menuState = document.querySelector("#menuState");
  const playState = document.querySelector("#playState");
  const resultState = document.querySelector("#resultState");
  const startButton = document.querySelector("#startButton");
  const restartButton = document.querySelector("#restartButton");
  const canvas = document.querySelector("#gameCanvas");
  const damageFlash = document.querySelector("#damageFlash");
  const timeValue = document.querySelector("#timeValue");
  const scoreValue = document.querySelector("#scoreValue");
  const livesValue = document.querySelector("#livesValue");
  const resultTitle = document.querySelector("#resultTitle");
  const resultSummary = document.querySelector("#resultSummary");
  const finalScore = document.querySelector("#finalScore");
  const survivalTime = document.querySelector("#survivalTime");
  const context = canvas?.getContext("2d");

  if (
    !gameStage ||
    !menuState ||
    !playState ||
    !resultState ||
    !startButton ||
    !restartButton ||
    !canvas ||
    !damageFlash ||
    !timeValue ||
    !scoreValue ||
    !livesValue ||
    !resultTitle ||
    !resultSummary ||
    !finalScore ||
    !survivalTime ||
    !context
  ) {
    return;
  }

  const motionPreference = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
  const keys = new Set();
  const obstacles = [];
  const collectibles = [];
  const particles = [];
  const scorePopups = [];
  const stars = Array.from({ length: 110 }, (_, index) => {
    const seeded = (salt) => {
      const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
      return value - Math.floor(value);
    };

    return {
      x: seeded(1) * WORLD_WIDTH,
      y: seeded(2) * WORLD_HEIGHT,
      radius: 0.4 + seeded(3) * 1.4,
      alpha: 0.12 + seeded(4) * 0.36,
      speed: 5 + seeded(5) * 16,
    };
  });

  const player = {
    x: WORLD_WIDTH / 2,
    y: WORLD_HEIGHT - 78,
    radius: PLAYER_RADIUS,
  };

  let gameState = "menu";
  let animationFrame = null;
  let lastTimestamp = 0;
  let timeLeft = DURATION;
  let elapsedTime = 0;
  let score = 0;
  let lives = STARTING_LIVES;
  let invulnerableTime = 0;
  let hitShakeTime = 0;
  let hazardSpawnTimer = 0;
  let collectibleSpawnTimer = 0;
  let reduceMotion = motionPreference.matches;

  const randomBetween = (minimum, maximum) =>
    minimum + Math.random() * (maximum - minimum);

  const configureCanvas = () => {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(WORLD_WIDTH * pixelRatio);
    canvas.height = Math.round(WORLD_HEIGHT * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  };

  const updateHud = () => {
    timeValue.textContent = Math.max(0, timeLeft).toFixed(1);
    scoreValue.textContent = String(score);
    livesValue.textContent = String(lives);
  };

  const clearWorld = () => {
    obstacles.length = 0;
    collectibles.length = 0;
    particles.length = 0;
    scorePopups.length = 0;
    keys.clear();
  };

  const spawnHazard = () => {
    const radius = randomBetween(15, 27);
    obstacles.push({
      x: randomBetween(radius + 24, WORLD_WIDTH - radius - 24),
      y: -radius - 12,
      radius,
      speedY: randomBetween(135, 205),
      speedX: randomBetween(-24, 24),
      rotation: Math.random() * Math.PI * 2,
      spin: randomBetween(-1.4, 1.4),
    });
  };

  const spawnCollectible = () => {
    collectibles.push({
      x: randomBetween(36, WORLD_WIDTH - 36),
      y: -26,
      radius: 10,
      speedY: randomBetween(105, 155),
      rotation: Math.random() * Math.PI,
    });
  };

  const spawnBurst = (x, y, color, amount = 12) => {
    const particleCount = reduceMotion ? Math.ceil(amount / 2) : amount;

    for (let index = 0; index < particleCount; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = randomBetween(35, 145);
      particles.push({
        x,
        y,
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed,
        life: randomBetween(0.3, 0.7),
        maxLife: 0.7,
        color,
        size: randomBetween(1.3, 3.2),
      });
    }

    if (particles.length > MAX_PARTICLES) {
      particles.splice(0, particles.length - MAX_PARTICLES);
    }
  };

  const triggerDamageFeedback = () => {
    damageFlash.classList.remove("is-active");
    void damageFlash.offsetWidth;
    damageFlash.classList.add("is-active");
    hitShakeTime = reduceMotion ? 0 : 0.28;
  };

  const collectCore = (collectible) => {
    score += 10;
    spawnBurst(
      collectible.x,
      collectible.y,
      "rgba(126, 247, 255, 0.95)",
      15,
    );
    scorePopups.push({
      x: collectible.x,
      y: collectible.y,
      life: 0.65,
      text: "+10",
    });
  };

  const endGame = (reason) => {
    if (gameState !== "playing") {
      return;
    }

    gameState = "result";
    keys.clear();

    if (animationFrame !== null) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }

    const survived = Math.min(DURATION, Math.max(0, elapsedTime));
    resultTitle.textContent = reason === "time" ? "时间到" : "生命耗尽";
    resultSummary.textContent =
      reason === "time"
        ? "你成功撑过了 60 秒，能量回收任务完成。"
        : "防护值已经归零，但本次的数据仍被记录。";
    finalScore.textContent = String(score);
    survivalTime.textContent = `${survived.toFixed(1)}s`;
    playState.hidden = true;
    resultState.hidden = false;
    gameStage.dataset.state = "result";
    restartButton.focus({ preventScroll: true });
  };

  const damagePlayer = (obstacle) => {
    lives -= 1;
    invulnerableTime = 1.15;
    triggerDamageFeedback();
    spawnBurst(obstacle.x, obstacle.y, "rgba(202, 174, 255, 0.95)", 20);
    updateHud();

    if (lives <= 0) {
      endGame("lives");
    }
  };

  const startGame = () => {
    clearWorld();
    configureCanvas();
    gameState = "playing";
    lastTimestamp = 0;
    timeLeft = DURATION;
    elapsedTime = 0;
    score = 0;
    lives = STARTING_LIVES;
    invulnerableTime = 0;
    hitShakeTime = 0;
    hazardSpawnTimer = 0.35;
    collectibleSpawnTimer = 0.65;
    player.x = WORLD_WIDTH / 2;
    player.y = WORLD_HEIGHT - 78;
    menuState.hidden = true;
    resultState.hidden = true;
    playState.hidden = false;
    gameStage.dataset.state = "playing";
    updateHud();
    drawWorld(0);
    canvas.focus({ preventScroll: true });
    animationFrame = window.requestAnimationFrame(gameLoop);
  };

  const updatePlayer = (delta) => {
    const horizontal =
      (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) -
      (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0);
    const vertical =
      (keys.has("ArrowDown") || keys.has("KeyS") ? 1 : 0) -
      (keys.has("ArrowUp") || keys.has("KeyW") ? 1 : 0);
    const length = Math.hypot(horizontal, vertical);

    if (length === 0) {
      return;
    }

    const movement = (PLAYER_SPEED * delta) / length;
    player.x = Math.min(
      WORLD_WIDTH - player.radius - 18,
      Math.max(player.radius + 18, player.x + horizontal * movement),
    );
    player.y = Math.min(
      WORLD_HEIGHT - player.radius - 18,
      Math.max(player.radius + 18, player.y + vertical * movement),
    );
  };

  const updateObjects = (delta) => {
    hazardSpawnTimer -= delta;
    collectibleSpawnTimer -= delta;

    if (hazardSpawnTimer <= 0) {
      spawnHazard();
      hazardSpawnTimer = randomBetween(0.5, 0.72);
    }

    if (collectibleSpawnTimer <= 0) {
      spawnCollectible();
      collectibleSpawnTimer = randomBetween(0.78, 1.12);
    }

    for (let index = obstacles.length - 1; index >= 0; index -= 1) {
      const obstacle = obstacles[index];
      obstacle.x += obstacle.speedX * delta;
      obstacle.y += obstacle.speedY * delta;
      obstacle.rotation += obstacle.spin * delta;

      if (obstacle.x < obstacle.radius) {
        obstacle.x = obstacle.radius;
        obstacle.speedX = Math.abs(obstacle.speedX);
      } else if (obstacle.x > WORLD_WIDTH - obstacle.radius) {
        obstacle.x = WORLD_WIDTH - obstacle.radius;
        obstacle.speedX = -Math.abs(obstacle.speedX);
      }

      if (obstacle.y - obstacle.radius > WORLD_HEIGHT + 24) {
        obstacles.splice(index, 1);
        continue;
      }

      const distance = Math.hypot(
        obstacle.x - player.x,
        obstacle.y - player.y,
      );

      if (
        distance < obstacle.radius + player.radius &&
        invulnerableTime <= 0
      ) {
        obstacles.splice(index, 1);
        damagePlayer(obstacle);
      }
    }

    for (let index = collectibles.length - 1; index >= 0; index -= 1) {
      const collectible = collectibles[index];
      collectible.y += collectible.speedY * delta;
      collectible.rotation += delta * 1.8;

      if (collectible.y - collectible.radius > WORLD_HEIGHT + 20) {
        collectibles.splice(index, 1);
        continue;
      }

      const distance = Math.hypot(
        collectible.x - player.x,
        collectible.y - player.y,
      );

      if (distance < collectible.radius + player.radius + 3) {
        collectibles.splice(index, 1);
        collectCore(collectible);
      }
    }
  };

  const updateParticles = (delta) => {
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      const particle = particles[index];
      particle.life -= delta;
      particle.x += particle.velocityX * delta;
      particle.y += particle.velocityY * delta;
      particle.velocityX *= 0.98;
      particle.velocityY *= 0.98;

      if (particle.life <= 0) {
        particles.splice(index, 1);
      }
    }

    for (let index = scorePopups.length - 1; index >= 0; index -= 1) {
      const popup = scorePopups[index];
      popup.life -= delta;
      popup.y -= 34 * delta;

      if (popup.life <= 0) {
        scorePopups.splice(index, 1);
      }
    }
  };

  const update = (delta) => {
    elapsedTime += delta;
    timeLeft = Math.max(0, DURATION - elapsedTime);
    invulnerableTime = Math.max(0, invulnerableTime - delta);
    hitShakeTime = Math.max(0, hitShakeTime - delta);
    updatePlayer(delta);
    updateObjects(delta);
    updateParticles(delta);
    updateHud();

    if (timeLeft <= 0) {
      endGame("time");
    }
  };

  const drawBackdrop = (clock) => {
    context.fillStyle = "#040913";
    context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    const glow = context.createRadialGradient(
      WORLD_WIDTH * 0.72,
      WORLD_HEIGHT * 0.22,
      20,
      WORLD_WIDTH * 0.72,
      WORLD_HEIGHT * 0.22,
      WORLD_WIDTH * 0.62,
    );
    glow.addColorStop(0, "rgba(79, 125, 255, 0.11)");
    glow.addColorStop(0.55, "rgba(28, 77, 168, 0.045)");
    glow.addColorStop(1, "rgba(4, 9, 19, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    context.save();
    context.strokeStyle = "rgba(122, 196, 255, 0.055)";
    context.lineWidth = 1;

    for (let x = 0; x <= WORLD_WIDTH; x += 48) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, WORLD_HEIGHT);
      context.stroke();
    }

    for (let y = 0; y <= WORLD_HEIGHT; y += 48) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(WORLD_WIDTH, y);
      context.stroke();
    }

    context.restore();

    stars.forEach((star) => {
      const offset = reduceMotion ? 0 : (clock * star.speed) % WORLD_HEIGHT;
      const y = (star.y + offset) % WORLD_HEIGHT;
      context.fillStyle = `rgba(185, 236, 255, ${star.alpha})`;
      context.beginPath();
      context.arc(star.x, y, star.radius, 0, Math.PI * 2);
      context.fill();
    });
  };

  const drawHazard = (obstacle, clock) => {
    context.save();
    context.translate(obstacle.x, obstacle.y);
    context.rotate(obstacle.rotation);
    context.shadowColor = "rgba(146, 125, 255, 0.58)";
    context.shadowBlur = 18;
    context.fillStyle = "rgba(102, 75, 181, 0.34)";
    context.strokeStyle = "rgba(210, 188, 255, 0.9)";
    context.lineWidth = 2;
    context.beginPath();

    for (let index = 0; index < 6; index += 1) {
      const angle = (index / 6) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle) * obstacle.radius;
      const y = Math.sin(angle) * obstacle.radius;

      if (index === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }

    context.closePath();
    context.fill();
    context.stroke();

    const pulse = reduceMotion ? 0.7 : 0.5 + Math.sin(clock * 4) * 0.15;
    context.strokeStyle = `rgba(218, 198, 255, ${pulse})`;
    context.lineWidth = 1;
    context.beginPath();
    context.arc(0, 0, obstacle.radius * 0.54, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  };

  const drawCollectible = (collectible, clock) => {
    context.save();
    context.translate(collectible.x, collectible.y);
    context.rotate(collectible.rotation);
    context.shadowColor = "rgba(102, 221, 255, 0.82)";
    context.shadowBlur = 22;
    context.fillStyle = "rgba(102, 221, 255, 0.86)";
    context.strokeStyle = "#e9fdff";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(0, -collectible.radius);
    context.lineTo(collectible.radius, 0);
    context.lineTo(0, collectible.radius);
    context.lineTo(-collectible.radius, 0);
    context.closePath();
    context.fill();
    context.stroke();

    if (!reduceMotion) {
      context.globalAlpha = 0.35 + Math.sin(clock * 5) * 0.12;
      context.strokeStyle = "rgba(169, 199, 255, 0.9)";
      context.beginPath();
      context.arc(0, 0, collectible.radius * 1.9, 0, Math.PI * 2);
      context.stroke();
    }

    context.restore();
  };

  const drawPlayer = (clock) => {
    context.save();
    context.translate(player.x, player.y);

    if (invulnerableTime > 0 && Math.floor(clock * 16) % 2 === 0) {
      context.globalAlpha = 0.38;
    }

    context.shadowColor = "rgba(102, 221, 255, 0.88)";
    context.shadowBlur = 24;
    context.fillStyle = "rgba(8, 30, 53, 0.96)";
    context.strokeStyle = "rgba(227, 253, 255, 0.96)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -player.radius - 4);
    context.lineTo(player.radius, player.radius);
    context.lineTo(0, player.radius * 0.55);
    context.lineTo(-player.radius, player.radius);
    context.closePath();
    context.fill();
    context.stroke();

    context.fillStyle = "rgba(102, 221, 255, 0.92)";
    context.beginPath();
    context.arc(0, 0, player.radius * 0.28, 0, Math.PI * 2);
    context.fill();

    if (invulnerableTime > 0 && !reduceMotion) {
      context.shadowBlur = 0;
      context.strokeStyle = "rgba(102, 221, 255, 0.34)";
      context.beginPath();
      context.arc(
        0,
        0,
        player.radius + 12 + Math.sin(clock * 8) * 2,
        0,
        Math.PI * 2,
      );
      context.stroke();
    }

    context.restore();
  };

  const drawParticles = () => {
    particles.forEach((particle) => {
      context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      context.fillStyle = particle.color;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
  };

  const drawScorePopups = () => {
    context.save();
    context.textAlign = "center";
    context.font = "600 16px Georgia, serif";
    context.fillStyle = "#dffbff";
    scorePopups.forEach((popup) => {
      context.globalAlpha = Math.max(0, popup.life / 0.65);
      context.fillText(popup.text, popup.x, popup.y);
    });
    context.restore();
  };

  const drawWorld = (clock) => {
    context.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    context.save();

    if (hitShakeTime > 0 && !reduceMotion) {
      const strength = (hitShakeTime / 0.28) * 9;
      context.translate(
        randomBetween(-strength, strength),
        randomBetween(-strength, strength),
      );
    }

    drawBackdrop(clock);
    obstacles.forEach((obstacle) => drawHazard(obstacle, clock));
    collectibles.forEach((collectible) =>
      drawCollectible(collectible, clock),
    );
    drawParticles();
    drawScorePopups();
    drawPlayer(clock);
    context.restore();
  };

  const gameLoop = (timestamp) => {
    if (gameState !== "playing") {
      animationFrame = null;
      return;
    }

    if (lastTimestamp === 0) {
      lastTimestamp = timestamp;
    }

    const delta = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
    lastTimestamp = timestamp;
    update(delta);

    if (gameState === "playing") {
      drawWorld(timestamp / 1000);
      animationFrame = window.requestAnimationFrame(gameLoop);
    }
  };

  const movementKeys = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
  ]);

  window.addEventListener("keydown", (event) => {
    if (gameState !== "playing" || !movementKeys.has(event.code)) {
      return;
    }

    event.preventDefault();
    keys.add(event.code);
  });

  window.addEventListener("keyup", (event) => {
    keys.delete(event.code);
  });

  window.addEventListener("blur", () => {
    keys.clear();
  });

  document.addEventListener("visibilitychange", () => {
    lastTimestamp = 0;

    if (document.hidden) {
      keys.clear();
    }
  });

  motionPreference.addEventListener("change", (event) => {
    reduceMotion = event.matches;
  });

  window.addEventListener("resize", configureCanvas);
  startButton.addEventListener("click", startGame);
  restartButton.addEventListener("click", startGame);
  configureCanvas();
})();
