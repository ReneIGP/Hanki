import type { Point } from '../types/point';

export const SEQ_LEN = 30;
export const NUM_LANDMARKS = 21;
export const NUM_PAIRS = (NUM_LANDMARKS * (NUM_LANDMARKS - 1)) / 2; // 210 pairs
export const FEATURES_PER_PAIR = 3; // dx, dy, dz
export const FEATURES_PER_FRAME = NUM_PAIRS * FEATURES_PER_PAIR; // 630 features per frame

// Extract landmark vectors with pairwise distances (matching Python implementation)
export const extractLandmarkVectors = (landmarks: number[]): number[] => {
  if (landmarks.length !== 63) return [];

  // Convert flat array back to coordinate objects
  const coords: Point[] = [];
  for (let i = 0; i < NUM_LANDMARKS; i++) {
    coords.push({
      x: landmarks[i * 3],
      y: landmarks[i * 3 + 1],
      z: landmarks[i * 3 + 2]
    });
  }

  // Calculate hand width (distance between landmarks 5 and 17)
  const p1 = coords[5];
  const p2 = coords[17];
  const handWidth = Math.sqrt(
    Math.pow(p2.x - p1.x, 2) +
    Math.pow(p2.y - p1.y, 2) +
    Math.pow(p2.z - p1.z, 2)
  );

  // Avoid division by zero
  if (handWidth === 0) return [];

  const vectors: number[] = [];

  // Calculate pairwise distances between all landmarks
  for (let i = 0; i < NUM_LANDMARKS; i++) {
    const xi = coords[i].x;
    const yi = coords[i].y;
    const zi = coords[i].z;

    for (let j = i + 1; j < NUM_LANDMARKS; j++) {
      const xj = coords[j].x;
      const yj = coords[j].y;
      const zj = coords[j].z;

      // Calculate normalized differences
      const dx = (xj - xi) / handWidth;
      const dy = (yj - yi) / handWidth;
      const dz = (zj - zi) / handWidth;

      vectors.push(dx, dy, dz);
    }
  }

  return vectors;
};

export const interpolateSequence = (sequence: number[][], targetLen: number): number[][] => {
  const currentLen = sequence.length;
  if (currentLen === targetLen) return sequence;

  const interpolated: number[][] = [];
  for (let i = 0; i < targetLen; i++) {
    const pos = (i * (currentLen - 1)) / (targetLen - 1);
    const lowerIndex = Math.floor(pos);
    const upperIndex = Math.min(Math.ceil(pos), currentLen - 1);
    const weight = pos - lowerIndex;

    const lowerFrame = sequence[lowerIndex];
    const upperFrame = sequence[upperIndex];

    const interpolatedFrame = lowerFrame.map((val, idx) => 
      (1 - weight) * val + weight * upperFrame[idx]
    );

    interpolated.push(interpolatedFrame);
  }

  return interpolated;
};

export const processSequence = (buffer: number[][]): number[][] => {
  const bufferLen = buffer.length;

  if (bufferLen === 0) {
    return [];
  }

  if (bufferLen < SEQ_LEN) {
    return interpolateSequence(buffer, SEQ_LEN);
  }

  if (bufferLen > SEQ_LEN && bufferLen <= 2 * SEQ_LEN) {
    const step = bufferLen / SEQ_LEN;
    const downsampled: number[][] = [];
    for (let i = 0; i < SEQ_LEN; i++) {
      const index = Math.floor(i * step);
      downsampled.push(buffer[index]);
    }
    return downsampled;
  }

  if (bufferLen > 2 * SEQ_LEN) {
    return [];
  }

  return buffer;
};