function App() {
  return (
    <main>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__content">
          <p className="eyebrow">个人主页</p>
          <h1 id="hero-title">准时到站</h1>
          <p className="hero__intro">正在学习 AI 协作开发。</p>
          <a className="button" href="#projects">
            查看项目
          </a>
        </div>
        <div className="hero__mark" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </section>

      <section
        className="projects"
        id="projects"
        aria-labelledby="projects-title"
      >
        <div className="section-heading">
          <p className="eyebrow">项目展示</p>
          <h2 id="projects-title">学习项目</h2>
        </div>
        <article className="project-card">
          <span className="project-card__number" aria-hidden="true">
            01
          </span>
          <div>
            <h3>学习笔记</h3>
            <p>记录课程练习</p>
          </div>
        </article>
      </section>
    </main>
  );
}

export default App;
