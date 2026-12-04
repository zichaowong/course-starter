import { useEffect, useRef, useState } from "react";
import MemoryGame from "./MemoryGame";
import ParticleField from "./ParticleField";

const sections = [
  { id: "home", label: "首屏" },
  { id: "education", label: "教育经历" },
  { id: "work", label: "工作经历" },
  { id: "projects", label: "项目与开源" },
  { id: "memory", label: "记忆翻牌" },
] as const;

type SectionId = (typeof sections)[number]["id"];

function App() {
  const [activeSection, setActiveSection] = useState(0);
  const activeSectionRef = useRef(0);
  const sectionRefs = useRef<Record<SectionId, HTMLElement | null>>({
    home: null,
    education: null,
    work: null,
    projects: null,
    memory: null,
  });
  const wheelLocked = useRef(false);
  const wheelUnlockTimer = useRef<number | null>(null);

  const selectSection = (index: number) => {
    activeSectionRef.current = index;
    setActiveSection(index);
  };

  const goToSection = (index: number) => {
    const section = sections[index];
    const element = sectionRefs.current[section.id];

    if (!element) {
      return;
    }

    selectSection(index);
    element.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (!visibleEntry) {
          return;
        }

        const index = sections.findIndex(
          (section) => section.id === visibleEntry.target.id,
        );

        if (index >= 0) {
          activeSectionRef.current = index;
          setActiveSection(index);
        }
      },
      {
        rootMargin: "-45% 0px -45% 0px",
        threshold: 0,
      },
    );

    sections.forEach((section) => {
      const element = sectionRefs.current[section.id];

      if (element) {
        observer.observe(element);
      }
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const desktopLayout = window.matchMedia("(min-width: 901px)");

    const handleWheel = (event: WheelEvent) => {
      if (
        !desktopLayout.matches ||
        event.ctrlKey ||
        Math.abs(event.deltaY) < 1
      ) {
        return;
      }

      event.preventDefault();

      if (wheelLocked.current) {
        return;
      }

      const direction = event.deltaY > 0 ? 1 : -1;
      const targetIndex = Math.min(
        sections.length - 1,
        Math.max(0, activeSectionRef.current + direction),
      );

      if (targetIndex === activeSectionRef.current) {
        return;
      }

      wheelLocked.current = true;
      goToSection(targetIndex);

      if (wheelUnlockTimer.current !== null) {
        window.clearTimeout(wheelUnlockTimer.current);
      }

      wheelUnlockTimer.current = window.setTimeout(() => {
        wheelLocked.current = false;
        wheelUnlockTimer.current = null;
      }, 650);
    };

    window.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      window.removeEventListener("wheel", handleWheel);

      if (wheelUnlockTimer.current !== null) {
        window.clearTimeout(wheelUnlockTimer.current);
      }
    };
  }, []);

  return (
    <>
      <ParticleField activeSection={activeSection} />
      <nav className="section-dots" aria-label="页面板块导航">
        {sections.map((section, index) => (
          <button
            className={`section-dots__button section-dots__button--${section.id}${
              activeSection === index ? " is-active" : ""
            }`}
            type="button"
            aria-label={`切换到${section.label}`}
            aria-current={
              activeSection === index ? ("location" as const) : undefined
            }
            onClick={() => goToSection(index)}
            key={section.id}
          />
        ))}
      </nav>

      <main>
        <section
          className={`hero${activeSection === 0 ? " is-active" : ""}`}
          id="home"
          ref={(element) => {
            sectionRefs.current.home = element;
          }}
          aria-labelledby="hero-title"
        >
        <div className="hero__content">
          <p className="eyebrow">个人主页</p>
          <h1 id="hero-title">王鹏</h1>
          <p className="hero__intro">
            厦门理工学院物联网工程专业 2024
            届本科毕业生，现于厦门从事单片机开发工作。
          </p>
          <div className="hero__status">
            <span className="hero__status-label">当前状态</span>
            <p>
              日常围绕 STM32 / ESP32
              做嵌入式固件与传感器采集，业余在系统学习 AI 协作开发。
            </p>
          </div>
          <a className="button" href="#projects">
            查看项目
          </a>
        </div>
        <div
          className="hero__mark"
          data-particle-art="home"
          aria-hidden="true"
        />
        </section>

        <section
          className={`story-section story-section--education${
            activeSection === 1 ? " is-active" : ""
          }`}
          id="education"
          ref={(element) => {
            sectionRefs.current.education = element;
          }}
          aria-labelledby="education-title"
        >
        <div
          className="story-art story-art--education"
          data-particle-art="education"
          aria-hidden="true"
        />
        <div className="story-section__content">
          <div className="section-heading">
            <p className="eyebrow">&nbsp;</p>
            <h2 id="education-title">教育经历</h2>
          </div>
          <div className="timeline">
            <article className="timeline-item">
              <p className="timeline-item__date">2020.09 – 2024.06</p>
              <div>
                <h3>
                  厦门理工学院 · 计算机与信息工程学院 · 物联网工程（本科）
                </h3>
                <p className="timeline-item__description">
                  在校期间参与学院电子设计竞赛培训，负责嵌入式端固件部分。
                </p>
              </div>
            </article>
          </div>
        </div>
        </section>

        <section
          className={`story-section story-section--work${
            activeSection === 2 ? " is-active" : ""
          }`}
          id="work"
          ref={(element) => {
            sectionRefs.current.work = element;
          }}
          aria-labelledby="work-title"
        >
        <div className="story-section__content">
          <div className="section-heading">
            <p className="eyebrow">&nbsp;</p>
            <h2 id="work-title">工作经历</h2>
          </div>
          <div className="timeline">
            <article className="timeline-item">
              <p className="timeline-item__date">2024.10 – 至今</p>
              <div>
                <h3>厦门某智能硬件公司 · 研发工程师</h3>
                <p className="timeline-item__description">
                  基于 STM32 / ESP32 的采集类终端固件开发
                </p>
              </div>
            </article>
          </div>
        </div>
        <div
          className="story-art story-art--work"
          data-particle-art="work"
          aria-hidden="true"
        />
        </section>

        <section
          className={`story-section story-section--projects projects${
            activeSection === 3 ? " is-active" : ""
          }`}
          id="projects"
          ref={(element) => {
            sectionRefs.current.projects = element;
          }}
          aria-labelledby="projects-title"
        >
        <div
          className="story-art story-art--projects"
          data-particle-art="projects"
          aria-hidden="true"
        />
        <div className="story-section__content">
          <div className="section-heading">
            <p className="eyebrow">&nbsp;</p>
            <h2 id="projects-title">项目与开源</h2>
          </div>
          <div className="project-list">
            <article className="project-card">
              <span className="project-card__number" aria-hidden="true">
                01
              </span>
              <div>
                <h3>stm32-multi-sensor-terminal</h3>
                <p>
                  基于 STM32
                  的多通道环境传感器采集终端固件，支持 I2C/SPI
                  传感器定时采集与串口上报。
                </p>
              </div>
            </article>
            <article className="project-card">
              <span className="project-card__number" aria-hidden="true">
                02
              </span>
              <div>
                <h3>esp32-mqtt-sensor-node</h3>
                <p>
                  ESP32 无线传感器节点，通过 Wi-Fi/MQTT
                  上报温湿度光照数据，带断网缓存补传。
                </p>
              </div>
            </article>
          </div>
        </div>
        </section>

        <section
          className={`story-section memory-section${
            activeSection === 4 ? " is-active" : ""
          }`}
          id="memory"
          ref={(element) => {
            sectionRefs.current.memory = element;
          }}
          aria-labelledby="memory-title"
        >
          <div
            className="memory-star-anchor"
            data-particle-art="memory"
            aria-hidden="true"
          />
          <div className="memory-section__intro">
            <div className="section-heading">
              <p className="eyebrow">互动小游戏</p>
              <h2 id="memory-title">记忆翻牌</h2>
            </div>
            <p className="memory-section__description">
              从一张照片中寻找相同的切片。控制回合和用时，用尽可能少的翻牌揭开完整画面。
            </p>
            <div className="memory-section__legend" aria-label="评级标准">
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
