import { useEffect, useRef, useState } from "react";
import {
  computeConduitGeometry,
  mapNormalizedToPixel,
  ViewportDimensions,
  ConduitGeometry,
} from "../geometry/coordinates";
import {
  calculateAmbientPulse,
  advanceParcelPosition,
} from "../physics/fluidMath";
import { cn } from "@/lib/cn";

export interface FluidConduitCanvasProps {
  progress?: number; // Normalized narrative progress [0, 1]
  velocity?: number; // Base flow velocity (pixels/frame)
  className?: string;
  isInteractive?: boolean;
}

interface FluidParcel {
  u: number; // Longitudinal progress [0, 1]
  v: number; // Radial offset [-0.8, 0.8]
  radius: number;
  alpha: number;
  color: string;
}

const TOTAL_PARCELS = 48; // Controlled deterministic parcel count

export function FluidConduitCanvas({
  progress = 0,
  velocity = 1.2,
  className,
}: FluidConduitCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [dimensions, setDimensions] = useState<ViewportDimensions>({
    width: 800,
    height: 320,
    dpr: 1,
  });

  // Mutable animation state (isolated from React render cycles)
  const animStateRef = useRef<{
    rafId: number | null;
    lastTime: number;
    parcels: FluidParcel[];
    geometry: ConduitGeometry;
    isVisible: boolean;
  }>({
    rafId: null,
    lastTime: 0,
    parcels: [],
    geometry: computeConduitGeometry({ width: 800, height: 320, dpr: 1 }),
    isVisible: true,
  });

  // Initialize deterministic fluid parcels once
  useEffect(() => {
    const initialParcels: FluidParcel[] = [];
    for (let i = 0; i < TOTAL_PARCELS; i++) {
      // Deterministic spread
      const u = (i / TOTAL_PARCELS);
      // Laminar distribution: parabolic clustering near center
      const seed = Math.sin(i * 99.7);
      const v = seed * 0.7;
      const radius = 2.5 + Math.abs(Math.sin(i * 13.3)) * 3.5;
      const alpha = 0.6 + Math.abs(Math.cos(i * 7.1)) * 0.35;
      // Dominant Arterial Crimson #C9182B with occasional Serum Amber #D48806 or Cryo Cobalt #0284C7
      const color =
        i % 8 === 0
          ? "#D48806" // Serum/platelet
          : i % 12 === 0
          ? "#0284C7" // Cryo tracer
          : "#C9182B"; // Oxygenated Arterial Crimson

      initialParcels.push({ u, v, radius, alpha, color });
    }
    animStateRef.current.parcels = initialParcels;
  }, []);

  // Detect prefers-reduced-motion
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setIsReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setIsReducedMotion(e.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // ResizeObserver for Container Sizing & DPR adjustment
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          const dpr = window.devicePixelRatio || 1;
          const nextDims = { width, height, dpr };
          setDimensions(nextDims);
          animStateRef.current.geometry = computeConduitGeometry(nextDims);

          // Update actual canvas backing store resolution
          const canvas = canvasRef.current;
          if (canvas) {
            canvas.width = width * dpr;
            canvas.height = height * dpr;
          }
        }
      }
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []);

  // IntersectionObserver to pause rendering when offscreen
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          animStateRef.current.isVisible = entry.isIntersecting;
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // 60 FPS RequestAnimationFrame Fluid Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let isRunning = true;

    const render = (time: number) => {
      if (!isRunning) return;

      const state = animStateRef.current;

      // Only draw when visible and not in reduced-motion mode
      if (state.isVisible && !isReducedMotion) {
        const dt = state.lastTime ? Math.min(time - state.lastTime, 50) : 16.67;
        state.lastTime = time;

        const { width, height, dpr } = dimensions;
        const geometry = state.geometry;

        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, width, height);

        // 1. Draw Quartz Conduit Chamber Boundary (1px etched line #1E2E38)
        ctx.strokeStyle = "#1E2E38";
        ctx.lineWidth = 1;

        if (geometry.orientation === "vertical") {
          const leftX = geometry.startX - geometry.radius;
          const rightX = geometry.startX + geometry.radius;
          ctx.beginPath();
          ctx.moveTo(leftX, geometry.startY);
          ctx.lineTo(leftX, geometry.endY);
          ctx.moveTo(rightX, geometry.startY);
          ctx.lineTo(rightX, geometry.endY);
          ctx.stroke();
        } else {
          const topY = geometry.startY - geometry.radius;
          const bottomY = geometry.startY + geometry.radius;
          ctx.beginPath();
          ctx.moveTo(geometry.startX, topY);
          ctx.lineTo(geometry.endX, topY);
          ctx.moveTo(geometry.startX, bottomY);
          ctx.lineTo(geometry.endX, bottomY);
          ctx.stroke();
        }

        // 2. Ambient 60 bpm Pulse (1.0 Hz)
        const pulse = calculateAmbientPulse(time, 60, 0.08);

        // 3. Update & Draw Biological Fluid Parcels
        const parcels = state.parcels;
        for (let i = 0; i < parcels.length; i++) {
          const p = parcels[i]!;

          // Advance longitudinal parcel position
          const flowSpeed = (velocity / geometry.length) * (1.2 - Math.abs(p.v) * 0.4);
          p.u = advanceParcelPosition(p.u, flowSpeed, 1.0, dt);

          // Map to physical pixel coords
          const { x, y } = mapNormalizedToPixel(p.u, p.v, geometry);
          const currentRadius = p.radius * pulse;

          ctx.beginPath();
          ctx.arc(x, y, Math.max(1, currentRadius), 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha * (0.85 + (pulse - 1.0));
          ctx.fill();
        }

        ctx.globalAlpha = 1.0;
        ctx.restore();
      }

      state.rafId = requestAnimationFrame(render);
    };

    // If reduced motion is active, draw static engineering blueprint once
    if (isReducedMotion) {
      const { width, height, dpr } = dimensions;
      const geometry = animStateRef.current.geometry;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      ctx.strokeStyle = "#1E2E38";
      ctx.lineWidth = 1;
      if (geometry.orientation === "vertical") {
        ctx.strokeRect(
          geometry.startX - geometry.radius,
          geometry.startY,
          geometry.radius * 2,
          geometry.length
        );
      } else {
        ctx.strokeRect(
          geometry.startX,
          geometry.startY - geometry.radius,
          geometry.length,
          geometry.radius * 2
        );
      }

      // Static parcel markers
      const parcels = animStateRef.current.parcels;
      for (const p of parcels) {
        const { x, y } = mapNormalizedToPixel(p.u, p.v, geometry);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(x - 2, y - 2, 4, 4);
      }
      ctx.restore();
    } else {
      animStateRef.current.rafId = requestAnimationFrame(render);
    }

    const animState = animStateRef.current;

    return () => {
      isRunning = false;
      if (animState.rafId !== null) {
        cancelAnimationFrame(animState.rafId);
        animState.rafId = null;
      }
    };
  }, [dimensions, isReducedMotion, velocity, progress]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Microfluidic Hemodynamic Conduit Simulation"
      className={cn(
        "relative w-full h-full min-h-[220px] bg-quartz overflow-hidden rounded border border-structural-line",
        className
      )}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block pointer-events-none"
        style={{ width: `${dimensions.width}px`, height: `${dimensions.height}px` }}
      />
      {/* Reduced-Motion Static Blueprint Badge */}
      {isReducedMotion && (
        <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-chamber border border-structural-line font-mono text-[10px] uppercase tracking-wider text-secondary-text">
          Static Blueprint Mode
        </div>
      )}
    </div>
  );
}
