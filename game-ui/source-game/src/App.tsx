import MemoryGame from "./MemoryGame";
import StarParticleField from "./StarParticleField";

function App() {
  return (
    <>
      <StarParticleField />
      <div className="navigation-placeholder" aria-hidden="true" />
      <main className="game-page">
        <section className="memory-page" aria-labelledby="memory-title">
          <div className="memory-page__intro">
            <div className="section-heading">
              <p className="eyebrow">互动小游戏</p>
              <h1 id="memory-title">记忆翻牌</h1>
            </div>
            <p className="memory-page__description">
              从一张照片中寻找相同的切片。控制回合和用时，用尽可能少的翻牌揭开完整画面。
            </p>
            <div className="memory-page__legend" aria-label="评级标准">
              <span>优秀 · 大图</span>
              <span>一般 · 80%</span>
              <span>差劲 · 50%</span>
            </div>
          </div>
          <MemoryGame />
          <div className="memory-mobile-notice" role="status">
            <strong>移动端暂不支持翻牌游戏</strong>
            <p>
              当前设备屏幕较小，翻牌游戏暂不支持移动端或小尺寸窗口。请使用桌面端访问。
            </p>
          </div>
        </section>
      </main>
    </>
  );
}

export default App;
