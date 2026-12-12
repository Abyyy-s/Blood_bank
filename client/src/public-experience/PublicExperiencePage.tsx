import { useEffect, useState, useRef } from "react";
import { SCENES } from "./state/narrativeState";
import { Scene01Awakening } from "./scenes/Scene01Awakening";
import { Scene02Intake } from "./scenes/Scene02Intake";
import { Scene03OpticalSieve } from "./scenes/Scene03OpticalSieve";
import { Scene04SerializedVault } from "./scenes/Scene04SerializedVault";
import { Scene05TraumaFifo } from "./scenes/Scene05TraumaFifo";
import { Scene06ColdChain } from "./scenes/Scene06ColdChain";
import { Scene07Bedside } from "./scenes/Scene07Bedside";
import { Scene08Threshold } from "./scenes/Scene08Threshold";
import { FluidConduitCanvas } from "@/visual-engine/canvas/FluidConduitCanvas";
import { OpticalLaserSieveSvg } from "@/visual-engine/svg/OpticalLaserSieveSvg";
import { ArrowUpRight, ArrowLeft, ArrowRight, Droplet } from "lucide-react";
import { Link } from "react-router";

export function PublicExperiencePage() {
  const main = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const chapters = Array.from(
      main.current!.querySelectorAll<HTMLElement>(".chapter"),
    );
    const update = () => {
      const offset = window.innerHeight * 0.42;
      const distance =
        document.documentElement.scrollHeight - window.innerHeight;
      const position =
        distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
      const index =
        chapters.filter(
          (chapter) => chapter.getBoundingClientRect().top <= offset,
        ).length - 1;
      setActive(distance <= 0 ? 0 : position === 1 ? 7 : Math.max(0, index));
      setProgress(position);
      main.current?.style.setProperty(
        "--travel",
        String(Math.min(1, window.scrollY / window.innerHeight)),
      );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  function jump(index: number) {
    main.current?.querySelectorAll(".chapter")[index]?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  return (
    <div className="journey">
      <header className="mast">
        <button className="brand" onClick={() => jump(0)}>
          <Droplet fill="currentColor" />
          Life Link
        </button>
        <nav aria-label="Explore Life Link">
          <button aria-current={active < 7} onClick={() => jump(0)}>
            The journey
          </button>
          <button aria-current={active === 7} onClick={() => jump(7)}>
            Workstations
          </button>
        </nav>
        <Link to="/login">
          Sign in <ArrowUpRight size={18} />
        </Link>
      </header>
      <main ref={main}>
        {/* Scene 01: Awakening */}
        <section
          id="scene-awakening"
          aria-label="Scene 01: The Awakening"
          className="chapter"
        >
          <Scene01Awakening onStart={() => jump(1)} />
        </section>

        {/* Scene 02: Intake & Splitting */}
        <section
          id="scene-intake"
          aria-label="Scene 02: Intake and Fractionation"
          className="chapter"
        >
          <Scene02Intake />
        </section>

        {/* Scene 03: 5-Gate Gauntlet */}
        <section
          id="scene-sieve"
          aria-label="Scene 03: The 5-Gate Gauntlet"
          className="chapter"
        >
          <Scene03OpticalSieve />
          <details className="simulation">
            <summary>Explore the flow simulation</summary>
            <div className="relative h-44 overflow-hidden">
              <FluidConduitCanvas progress={progress} velocity={1.6} />
              <OpticalLaserSieveSvg />
            </div>
          </details>
        </section>

        {/* Scene 04: Serialized Cryo-Vault */}
        <section
          id="scene-vault"
          aria-label="Scene 04: The Serialized Cryo Vault"
          className="chapter"
        >
          <Scene04SerializedVault />
        </section>

        {/* Scene 05: Trauma Demand & FIFO Match */}
        <section
          id="scene-fifo"
          aria-label="Scene 05: Trauma Demand and FIFO Match"
          className="chapter"
        >
          <Scene05TraumaFifo />
        </section>

        {/* Scene 06: Cold-Chain Courier Transit */}
        <section
          id="scene-transit"
          aria-label="Scene 06: Cold Chain Courier Transit"
          className="chapter"
        >
          <Scene06ColdChain />
        </section>

        {/* Scene 07: Bedside Delivery */}
        <section
          id="scene-bedside"
          aria-label="Scene 07: Bedside Delivery"
          className="chapter"
        >
          <Scene07Bedside />
        </section>

        {/* Scene 08: Threshold / Application Entry */}
        <section
          id="scene-threshold"
          aria-label="Scene 08: Operational Threshold"
          className="chapter"
        >
          <Scene08Threshold />
        </section>
      </main>
      <footer className="chapter-bar">
        <div aria-live="polite">
          <span>Stage {active + 1}/8</span>
          <strong>{SCENES[active]?.label}</strong>
        </div>
        <div className="track" aria-label="Journey progress">
          {SCENES.map((scene, index) => (
            <button
              key={scene.id}
              aria-label={scene.label}
              title={scene.label}
              aria-current={index === active ? "step" : undefined}
              onClick={() => jump(index)}
            />
          ))}
        </div>
        <div className="stepper">
          <button
            disabled={!active}
            aria-label="Previous scene"
            onClick={() => jump(active - 1)}
          >
            <ArrowLeft />
          </button>
          <button
            disabled={active === 7}
            aria-label="Next scene"
            onClick={() => jump(active + 1)}
          >
            <ArrowRight />
          </button>
        </div>
      </footer>
    </div>
  );
}
