import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";

const photoUrls = [
  "https://q6.itc.cn/images01/20260309/3cb6e3be0bf44f75b92e5d912629d47d.jpeg",
  "https://q3.itc.cn/images01/20260309/6b7337f4b5d44574a66782514edf6024.jpeg",
  "https://q3.itc.cn/images01/20260309/eca2847cd3da40f5a0bd31b0dfe24c4a.jpeg",
  "https://q3.itc.cn/images01/20260309/2c92f00e24af4fca93c544b68f85a093.jpeg",
  "https://q7.itc.cn/images01/20260309/fb8612408cc24506bd5b1a60eb33aa10.jpeg",
  "https://q4.itc.cn/images01/20260309/293ad23a3b0e4fc997c00e93efb9766e.jpeg",
  "https://q7.itc.cn/images01/20260309/7d792941851549dc9dfdde05476da349.jpeg",
  "https://q9.itc.cn/images01/20260309/38b3095fd22a40ada702af8d29d5909d.jpeg",
] as const;

type GameMode = 12 | 16;
type GamePhase =
  | "choosing"
  | "loading"
  | "playing"
  | "finishing"
  | "complete";
type Rating = "excellent" | "good" | "poor";

type ModeConfig = {
  pieces: number;
  columns: number;
  rows: number;
  excellentRounds: number;
  excellentSeconds: number;
  goodRounds: number;
  goodSeconds: number;
};

type MemoryCard = {
  id: string;
  pieceIndex: number;
  column: number;
  row: number;
  matched: boolean;
};

type GameResult = {
  rating: Rating;
  rounds: number;
  elapsedMs: number;
  imageWidth: number;
  imageHeight: number;
};

const modeConfig: Record<GameMode, ModeConfig> = {
  12: {
    pieces: 6,
    columns: 2,
    rows: 3,
    excellentRounds: 8,
    excellentSeconds: 90,
    goodRounds: 11,
    goodSeconds: 150,
  },
  16: {
    pieces: 8,
    columns: 2,
    rows: 4,
    excellentRounds: 10,
    excellentSeconds: 120,
    goodRounds: 14,
    goodSeconds: 200,
  },
};

const ratingLabels: Record<Rating, string> = {
  excellent: "优秀",
  good: "一般",
  poor: "差劲",
};

const ratingScales: Record<Rating, number> = {
  excellent: 1,
  good: 0.8,
  poor: 0.5,
};

const shuffle = <Item,>(items: Item[]) => {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }

  return items;
};

const createCards = (mode: GameMode) => {
  const config = modeConfig[mode];
  const cards: MemoryCard[] = [];

  for (let copy = 0; copy < 2; copy += 1) {
    for (let pieceIndex = 0; pieceIndex < config.pieces; pieceIndex += 1) {
      cards.push({
        id: `${mode}-${pieceIndex}-${copy}`,
        pieceIndex,
        column: pieceIndex % config.columns,
        row: Math.floor(pieceIndex / config.columns),
        matched: false,
      });
    }
  }

  return shuffle(cards);
};

const getRating = (
  mode: GameMode,
  rounds: number,
  elapsedSeconds: number,
): Rating => {
  const config = modeConfig[mode];

  if (
    rounds <= config.excellentRounds &&
    elapsedSeconds <= config.excellentSeconds
  ) {
    return "excellent";
  }

  if (rounds <= config.goodRounds && elapsedSeconds <= config.goodSeconds) {
    return "good";
  }

  return "poor";
};

const formatTime = (elapsedMs: number) => {
  const totalSeconds = Math.max(0, Math.ceil(elapsedMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
};

const blockKeyboardActivation = (event: KeyboardEvent<HTMLDivElement>) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
  }
};

function MemoryGame() {
  const [phase, setPhase] = useState<GamePhase>("choosing");
  const [mode, setMode] = useState<GameMode | null>(null);
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [rounds, setRounds] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [imageRatio, setImageRatio] = useState(1);
  const [imageUrl, setImageUrl] = useState("");
  const [imageError, setImageError] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const [isResolving, setIsResolving] = useState(false);

  const selectionRef = useRef<string[]>([]);
  const resolvingRef = useRef(false);
  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const turnTimerRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const imageRequestRef = useRef(0);
  const lastImageIndexRef = useRef<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const backgroundMusicGainRef = useRef<GainNode | null>(null);
  const backgroundMusicTimerRef = useRef<number | null>(null);
  const backgroundMusicStepRef = useRef(0);
  const lastHoverSoundRef = useRef(0);
  const celebrationPlayedRef = useRef(false);

  const ensureAudioContext = () => {
    if (audioContextRef.current === null) {
      try {
        audioContextRef.current = new AudioContext({
          latencyHint: "interactive",
        });
      } catch {
        return null;
      }
    }

    if (audioContextRef.current.state === "suspended") {
      void audioContextRef.current.resume().catch(() => undefined);
    }

    return audioContextRef.current;
  };

  const scheduleTone = (
    context: AudioContext,
    destination: AudioNode,
    frequency: number,
    startsIn: number,
    duration: number,
    volume: number,
    type: OscillatorType,
    endsAtFrequency = frequency,
  ) => {
    const startTime = context.currentTime + startsIn;
    const attackEnd = startTime + Math.min(0.012, duration * 0.3);
    const endTime = startTime + duration;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(1, endsAtFrequency),
      endTime,
    );
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, attackEnd);
    gain.gain.exponentialRampToValueAtTime(0.0001, endTime);
    oscillator.connect(gain);
    gain.connect(destination);
    oscillator.start(startTime);
    oscillator.stop(endTime + 0.02);
  };

  const playCardHoverSound = () => {
    const now = performance.now();

    if (now - lastHoverSoundRef.current < 45) {
      return;
    }

    const context = ensureAudioContext();

    if (!context) {
      return;
    }

    lastHoverSoundRef.current = now;
    scheduleTone(
      context,
      context.destination,
      620,
      0.005,
      0.065,
      0.055,
      "sine",
      760,
    );
  };

  const playCardFlipSound = () => {
    const context = ensureAudioContext();

    if (!context) {
      return;
    }

    scheduleTone(
      context,
      context.destination,
      250,
      0,
      0.085,
      0.1,
      "triangle",
      145,
    );
    scheduleTone(
      context,
      context.destination,
      760,
      0.008,
      0.045,
      0.045,
      "sine",
      920,
    );
  };

  const stopBackgroundMusic = () => {
    if (backgroundMusicTimerRef.current !== null) {
      window.clearInterval(backgroundMusicTimerRef.current);
      backgroundMusicTimerRef.current = null;
    }

    const context = audioContextRef.current;
    const musicGain = backgroundMusicGainRef.current;

    if (context && musicGain) {
      const now = context.currentTime;
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setTargetAtTime(0.0001, now, 0.035);
      window.setTimeout(() => musicGain.disconnect(), 180);
    }

    backgroundMusicGainRef.current = null;
  };

  const startBackgroundMusic = () => {
    if (backgroundMusicTimerRef.current !== null) {
      return;
    }

    const context = ensureAudioContext();

    if (!context) {
      return;
    }

    const musicGain = context.createGain();
    const now = context.currentTime;
    const melody = [
      440, 523.25, 659.25, 783.99, 659.25, 523.25, 587.33, 493.88,
    ] as const;
    const bass = [110, 110, 146.83, 164.81] as const;

    musicGain.gain.setValueAtTime(0.0001, now);
    musicGain.gain.exponentialRampToValueAtTime(5.12, now + 0.16);
    musicGain.connect(context.destination);
    backgroundMusicGainRef.current = musicGain;
    backgroundMusicStepRef.current = 0;

    const playStep = () => {
      const step = backgroundMusicStepRef.current;

      scheduleTone(
        context,
        musicGain,
        melody[step % melody.length],
        0.008,
        0.14,
        0.075,
        "triangle",
      );

      if (step % 4 === 0) {
        scheduleTone(
          context,
          musicGain,
          bass[Math.floor(step / 4) % bass.length],
          0,
          0.24,
          0.09,
          "sine",
        );
      }

      backgroundMusicStepRef.current += 1;
    };

    playStep();
    backgroundMusicTimerRef.current = window.setInterval(playStep, 185);
  };

  const playCelebrationSound = () => {
    const context = ensureAudioContext();

    if (!context) {
      return;
    }

    const notes = [523.25, 659.25, 783.99, 1046.5] as const;
    notes.forEach((frequency, index) => {
      scheduleTone(
        context,
        context.destination,
        frequency,
        index * 0.095,
        0.4,
        0.2,
        "sine",
        frequency * 1.01,
      );
    });
    scheduleTone(
      context,
      context.destination,
      1318.51,
      0.4,
      0.45,
      0.36,
      "triangle",
      1567.98,
    );
  };

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const clearPendingTimeouts = () => {
    clearTimer();

    if (turnTimerRef.current !== null) {
      window.clearTimeout(turnTimerRef.current);
      turnTimerRef.current = null;
    }

    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
  };

  const resetSession = () => {
    stopBackgroundMusic();
    clearPendingTimeouts();
    startTimeRef.current = null;
    selectionRef.current = [];
    resolvingRef.current = false;
    celebrationPlayedRef.current = false;
    setRevealedIds([]);
    setMatchedIds([]);
    setRounds(0);
    setElapsedMs(0);
    setResult(null);
    setIsResolving(false);
  };

  const choosePhotoIndex = () => {
    let nextIndex = Math.floor(Math.random() * photoUrls.length);

    if (
      photoUrls.length > 1 &&
      lastImageIndexRef.current === nextIndex
    ) {
      nextIndex = (nextIndex + 1 + Math.floor(Math.random() * 7)) %
        photoUrls.length;
    }

    lastImageIndexRef.current = nextIndex;
    return nextIndex;
  };

  const startTimer = () => {
    if (startTimeRef.current !== null) {
      return;
    }

    startTimeRef.current = performance.now();
    startBackgroundMusic();
    timerRef.current = window.setInterval(() => {
      if (startTimeRef.current !== null) {
        setElapsedMs(performance.now() - startTimeRef.current);
      }
    }, 200);
  };

  const stopTimer = () => {
    clearTimer();

    if (startTimeRef.current === null) {
      return elapsedMs;
    }

    const finalElapsed = performance.now() - startTimeRef.current;
    setElapsedMs(finalElapsed);
    return finalElapsed;
  };

  const startGame = (nextMode: GameMode) => {
    const requestId = imageRequestRef.current + 1;
    imageRequestRef.current = requestId;
    resetSession();
    setMode(nextMode);
    setPhase("loading");
    setImageError(false);

    const imageIndex = choosePhotoIndex();
    const nextImageUrl = photoUrls[imageIndex];
    const image = new Image();

    image.onload = () => {
      if (imageRequestRef.current !== requestId) {
        return;
      }

      if (image.naturalWidth <= 0 || image.naturalHeight <= 0) {
        setImageError(true);
        setPhase("choosing");
        return;
      }

      setImageUrl(nextImageUrl);
      setImageRatio(image.naturalWidth / image.naturalHeight);
      setCards(createCards(nextMode));
      setPhase("playing");
    };

    image.onerror = () => {
      if (imageRequestRef.current !== requestId) {
        return;
      }

      setImageError(true);
      setPhase("choosing");
    };

    image.src = nextImageUrl;
  };

  const returnToModes = () => {
    imageRequestRef.current += 1;
    resetSession();
    setMode(null);
    setCards([]);
    setImageError(false);
    setPhase("choosing");
  };

  const measureMiddleTwoColumns = () => {
    const board = boardRef.current;

    if (!board) {
      return { width: 0, height: 0 };
    }

    const boardBounds = board.getBoundingClientRect();
    const columnGap = Number.parseFloat(
      window.getComputedStyle(board).columnGap,
    );
    const safeColumnGap = Number.isFinite(columnGap) ? columnGap : 0;
    const isCompactTwelveCardBoard =
      mode === 12 && window.matchMedia("(max-width: 760px)").matches;
    const columnCount = isCompactTwelveCardBoard ? 3 : 4;
    const cardWidth =
      (boardBounds.width - safeColumnGap * (columnCount - 1)) / columnCount;

    return {
      width: Math.max(0, cardWidth * 2 + safeColumnGap),
      height: Math.max(0, boardBounds.height),
    };
  };

  const completeGame = (finalRounds: number) => {
    if (mode === null) {
      return;
    }

    const finalElapsed = stopTimer();
    stopBackgroundMusic();
    const elapsedSeconds = Math.ceil(finalElapsed / 1000);
    const imageSize = measureMiddleTwoColumns();
    setResult({
      rating: getRating(mode, finalRounds, elapsedSeconds),
      rounds: finalRounds,
      elapsedMs: finalElapsed,
      imageWidth: imageSize.width,
      imageHeight: imageSize.height,
    });
    setPhase("finishing");
    resolvingRef.current = true;
    setIsResolving(true);

    finishTimerRef.current = window.setTimeout(() => {
      finishTimerRef.current = null;
      resolvingRef.current = false;
      setIsResolving(false);
      setPhase("complete");
    }, 650);
  };

  const handleCardClick = (card: MemoryCard) => {
    if (
      phase !== "playing" ||
      resolvingRef.current ||
      card.matched ||
      selectionRef.current.includes(card.id)
    ) {
      return;
    }

    if (selectionRef.current.length === 0) {
      playCardFlipSound();
      startTimer();
      selectionRef.current = [card.id];
      setRevealedIds([card.id]);
      return;
    }

    if (selectionRef.current.length !== 1 || mode === null) {
      return;
    }

    playCardFlipSound();
    const firstCardId = selectionRef.current[0];
    const firstCard = cards.find((item) => item.id === firstCardId);

    if (!firstCard) {
      selectionRef.current = [];
      setRevealedIds([]);
      return;
    }

    const nextRounds = rounds + 1;
    selectionRef.current = [firstCardId, card.id];
    setRevealedIds([firstCardId, card.id]);
    setRounds(nextRounds);

    if (firstCard.pieceIndex === card.pieceIndex) {
      const nextMatchedIds = [...matchedIds, firstCardId, card.id];
      setCards((currentCards) =>
        currentCards.map((item) =>
          item.id === firstCardId || item.id === card.id
            ? { ...item, matched: true }
            : item,
        ),
      );
      setMatchedIds(nextMatchedIds);
      selectionRef.current = [];
      setRevealedIds([]);

      if (nextMatchedIds.length === cards.length) {
        completeGame(nextRounds);
      }

      return;
    }

    resolvingRef.current = true;
    setIsResolving(true);
    turnTimerRef.current = window.setTimeout(() => {
      turnTimerRef.current = null;
      selectionRef.current = [];
      resolvingRef.current = false;
      setRevealedIds([]);
      setIsResolving(false);
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 350 : 700);
  };

  useEffect(() => {
    if (phase === "complete" && !celebrationPlayedRef.current) {
      celebrationPlayedRef.current = true;
      playCelebrationSound();
    }
  }, [phase]);

  useEffect(() => {
    return () => {
      imageRequestRef.current += 1;
      stopBackgroundMusic();
      clearPendingTimeouts();
      const context = audioContextRef.current;
      audioContextRef.current = null;

      if (context) {
        void context.close();
      }
    };
  }, []);

  const config = mode === null ? null : modeConfig[mode];
  const matchedPairs = matchedIds.length / 2;
  const resultScale = result === null ? 1 : ratingScales[result.rating];
  const resultFrameStyle: CSSProperties | undefined =
    result === null
      ? undefined
      : {
          width: `${result.imageWidth * resultScale}px`,
          height: `${result.imageHeight * resultScale}px`,
        };

  return (
    <div
      className="memory-game"
      aria-live="polite"
      onKeyDownCapture={blockKeyboardActivation}
    >
      {phase === "choosing" && (
        <div className="memory-mode-panel">
          <div className="memory-mode-panel__heading">
            <p className="eyebrow">选择牌组</p>
            <h3>准备考验记忆了吗？</h3>
            <p>
              每次翻开两张照片切片，将相同切片配对。回合数和用时越少，最终照片展示得越大。
            </p>
          </div>
          <div className="memory-mode-list">
            {([12, 16] as const).map((modeOption) => (
              <button
                className="memory-mode-card"
                type="button"
                tabIndex={-1}
                onClick={() => startGame(modeOption)}
                key={modeOption}
              >
                <span className="memory-mode-card__number">{modeOption}</span>
                <span className="memory-mode-card__label">张牌</span>
                <span className="memory-mode-card__detail">
                  {modeConfig[modeOption].pieces} 组照片切片
                </span>
              </button>
            ))}
          </div>
          <div className="memory-mode-panel__rules">
            <span>每两张牌计 1 回合</span>
            <span>首次翻牌开始计时</span>
            <span>配对失败自动翻回</span>
          </div>
          {imageError && (
            <div className="memory-error" role="alert">
              <span>图片加载失败，请检查网络后重试。</span>
              {mode !== null && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => startGame(mode)}
                >
                  重新加载
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {phase === "loading" && (
        <div className="memory-loading" role="status">
          <span className="memory-loading__orbit" aria-hidden="true" />
          <p>正在展开照片...</p>
        </div>
      )}

      {(phase === "playing" || phase === "finishing") &&
        mode !== null &&
        config !== null && (
          <>
            <div className="memory-game__toolbar">
              <div className="memory-stats">
                <div className="memory-stat">
                  <span>模式</span>
                  <strong>{mode} 张</strong>
                </div>
                <div className="memory-stat">
                  <span>已配对</span>
                  <strong>
                    {matchedPairs}/{config.pieces}
                  </strong>
                </div>
                <div className="memory-stat">
                  <span>回合</span>
                  <strong>{rounds}</strong>
                </div>
                <div className="memory-stat">
                  <span>用时</span>
                  <strong>{formatTime(elapsedMs)}</strong>
                </div>
              </div>
              <div className="memory-game__actions">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => startGame(mode)}
                  disabled={isResolving}
                >
                  重新开始
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={returnToModes}
                  disabled={isResolving}
                >
                  选择模式
                </button>
              </div>
            </div>

            <div
              className={`memory-board memory-board--${mode}`}
              aria-label={`${mode} 张记忆翻牌游戏`}
              ref={boardRef}
            >
              {cards.map((card, index) => {
                const isRevealed =
                  card.matched || revealedIds.includes(card.id);
                const sliceAspect =
                  (imageRatio * config.rows) / config.columns;
                const backgroundPositionX =
                  config.columns === 1
                    ? "0%"
                    : `${(card.column / (config.columns - 1)) * 100}%`;
                const backgroundPositionY =
                  config.rows === 1
                    ? "0%"
                    : `${(card.row / (config.rows - 1)) * 100}%`;

                return (
                  <button
                    className={`memory-card${
                      isRevealed ? " is-revealed" : ""
                    }${card.matched ? " is-matched" : ""}`}
                    type="button"
                    tabIndex={-1}
                    aria-label={`第 ${index + 1} 张牌，${
                      card.matched
                        ? "已配对"
                        : isRevealed
                          ? `照片切片 ${card.pieceIndex + 1}`
                          : "未翻开"
                    }`}
                    onClick={() => handleCardClick(card)}
                    onMouseEnter={() => {
                      if (
                        phase === "playing" &&
                        !resolvingRef.current &&
                        !card.matched
                      ) {
                        playCardHoverSound();
                      }
                    }}
                    disabled={card.matched || phase === "finishing"}
                    style={{ aspectRatio: sliceAspect }}
                    key={card.id}
                  >
                    <span className="memory-card__inner">
                      <span className="memory-card__back" aria-hidden="true">
                        <span />
                      </span>
                      <span
                        className="memory-card__front"
                        aria-hidden="true"
                        style={{
                          backgroundImage: `url("${imageUrl}")`,
                          backgroundSize: `${config.columns * 100}% ${
                            config.rows * 100
                          }%`,
                          backgroundPosition: `${backgroundPositionX} ${backgroundPositionY}`,
                        }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

      {phase === "complete" && result !== null && mode !== null && (
        <div className={`memory-result memory-result--${result.rating}`}>
          <div className="memory-result__copy" role="status">
            <p className="eyebrow">本局评价</p>
            <h3>{ratingLabels[result.rating]}</h3>
            <p>
              共 {result.rounds} 回合，用时 {formatTime(result.elapsedMs)}。
              {result.rating === "excellent"
                ? "记忆与节奏都很出色。"
                : result.rating === "good"
                  ? "顺利完成了整张照片的配对。"
                  : "再熟悉一下牌面，下一局会更从容。"}
            </p>
            <div className="memory-result__actions">
              <button
                type="button"
                tabIndex={-1}
                onClick={() => startGame(mode)}
              >
                再玩一局
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={returnToModes}
              >
                选择模式
              </button>
            </div>
          </div>
          <div
            className="memory-result__image-frame"
            style={resultFrameStyle}
          >
            <img
              className="memory-result__image"
              src={imageUrl}
              alt="本局配对完成的照片"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default MemoryGame;
