// Geo math helpers for maritime route interpolation & open-sea lane tracking.

export interface Point2D {
  lon: number;
  lat: number;
}

/**
  Interpolates a position [lat, lon] and bearing along a multi-segment polyline path.
  progress: 0.0 (start) to 1.0 (end).
  laneOffset: perpendicular offset in degrees (-0.08 to +0.08) for parallel sea lanes.
*/
export function interpolateRoutePath(
  path: [number, number][],
  progress: number,
  laneOffset: number = 0.0,
): { lat: number; lon: number; heading: number } {
  if (!path || path.length === 0) {
    return { lat: 20.0, lon: 65.0, heading: 90 };
  }
  if (path.length === 1) {
    return { lat: path[0][1], lon: path[0][0], heading: 90 };
  }

  // Calculate cumulative segment lengths
  const segmentLengths: number[] = [];
  let totalLength = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const dx = path[i + 1][0] - path[i][0];
    const dy = path[i + 1][1] - path[i][1];
    const dist = Math.sqrt(dx * dx + dy * dy);
    segmentLengths.push(dist);
    totalLength += dist;
  }

  if (totalLength === 0) {
    return { lat: path[0][1], lon: path[0][0], heading: 90 };
  }

  // Clamp progress to [0, 1]
  const clampedProgress = Math.max(0.0, Math.min(1.0, progress));
  const targetDist = clampedProgress * totalLength;

  let currentDist = 0;
  let segIndex = 0;
  for (let i = 0; i < segmentLengths.length; i++) {
    if (currentDist + segmentLengths[i] >= targetDist || i === segmentLengths.length - 1) {
      segIndex = i;
      break;
    }
    currentDist += segmentLengths[i];
  }

  const p1 = path[segIndex];
  const p2 = path[segIndex + 1] || p1;
  const segLen = segmentLengths[segIndex] || 1;
  const segProgress = Math.max(0, Math.min(1, (targetDist - currentDist) / segLen));

  // Base interpolated coordinate
  let baseLon = p1[0] + (p2[0] - p1[0]) * segProgress;
  let baseLat = p1[1] + (p2[1] - p1[1]) * segProgress;

  // Compute heading (bearing angle in degrees 0-360)
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  let angleRad = Math.atan2(dx, dy); // 0 = North, PI/2 = East
  let heading = Math.round(((angleRad * 180) / Math.PI + 360) % 360);

  // Compute perpendicular vector for lane offset
  // Normal vector: (-dy, dx) normalized
  const mag = Math.sqrt(dx * dx + dy * dy) || 1;
  const perpLon = (-dy / mag) * laneOffset;
  const perpLat = (dx / mag) * laneOffset;

  return {
    lat: Math.round((baseLat + perpLat) * 10000) / 10000,
    lon: Math.round((baseLon + perpLon) * 10000) / 10000,
    heading,
  };
}
