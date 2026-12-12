import { ArrowDown } from "lucide-react";

export function Scene01Awakening({ onStart }: { onStart: () => void }) {
  return (
    <div className="opening">
      <div className="cell-art" aria-hidden="true">
        <img src="/cells.webp" alt="" />
      </div>
      <div className="opening-copy">
        <div className="eyebrow">Blood bank management</div>
        <h1>
          The journey
          <br />
          of <em>blood.</em>
        </h1>
        <p>
          Follow a single donation from the donor’s arm to the patient’s
          bedside.
        </p>
        <button onClick={onStart}>
          Explore the journey <ArrowDown size={18} />
        </button>
      </div>
      <details className="specimen">
        <summary>O− &nbsp; / &nbsp; UN-2026-08832</summary>
        <div>
          <strong>Blood is a perishable biological asset.</strong>
          <p>Whole blood intake · 450 mL · 44.2% hematocrit</p>
          <p>26 Aug 2026, 09:15 UTC · In quarantine</p>
          <p>Red cell storage · 2–6 °C · 42 days remaining</p>
          <p>Simulated pulse · 60 bpm · Flow 1.2 mL/s</p>
        </div>
      </details>
    </div>
  );
}
