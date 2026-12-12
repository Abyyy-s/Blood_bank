/**
 * Coordinate transformations for the Vitreous Capillary hybrid rendering pipeline.
 * Maps normalized biological path coordinates (progress u in [0, 1], radial offset v in [-1, 1])
 * to physical pixel coordinates across Desktop (Horizontal) and Mobile (Vertical Arterial Spine).
 */

export type LayoutOrientation = "horizontal" | "vertical";

export interface ViewportDimensions {
  width: number;
  height: number;
  dpr: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface ConduitGeometry {
  orientation: LayoutOrientation;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  length: number;
  radius: number;
}

/**
 * Determines layout orientation based on viewport width (< 768px -> vertical mobile spine).
 */
export function getLayoutOrientation(viewportWidth: number): LayoutOrientation {
  return viewportWidth < 768 ? "vertical" : "horizontal";
}

/**
 * Computes conduit physical geometry from viewport dimensions.
 */
export function computeConduitGeometry(
  dimensions: ViewportDimensions,
  padding = 32
): ConduitGeometry {
  const { width, height } = dimensions;
  const orientation = getLayoutOrientation(width);

  if (orientation === "vertical") {
    const centerX = width / 2;
    const startY = padding;
    const endY = height - padding;
    const length = Math.max(0, endY - startY);
    const radius = Math.min(width * 0.35, 120);

    return {
      orientation,
      startX: centerX,
      startY,
      endX: centerX,
      endY,
      length,
      radius,
    };
  }

  // Horizontal Desktop Layout
  const centerY = height / 2;
  const startX = padding;
  const endX = width - padding;
  const length = Math.max(0, endX - startX);
  const radius = Math.min(height * 0.35, 140);

  return {
    orientation,
    startX,
    startY: centerY,
    endX,
    endY: centerY,
    length,
    radius,
  };
}

/**
 * Transforms normalized biological coordinates (u: longitudinal [0, 1], v: cross-sectional [-1, 1])
 * into 2D physical canvas pixel coordinates.
 */
export function mapNormalizedToPixel(
  u: number,
  v: number,
  geometry: ConduitGeometry
): Point2D {
  const clampedU = Math.max(0, Math.min(1, u));
  const clampedV = Math.max(-1, Math.min(1, v));

  if (geometry.orientation === "vertical") {
    // Flow progresses along Y; cross-sectional dispersion along X
    const y = geometry.startY + clampedU * geometry.length;
    const x = geometry.startX + clampedV * geometry.radius;
    return { x, y };
  }

  // Horizontal layout: flow progresses along X; cross-sectional along Y
  const x = geometry.startX + clampedU * geometry.length;
  const y = geometry.startY + clampedV * geometry.radius;
  return { x, y };
}
