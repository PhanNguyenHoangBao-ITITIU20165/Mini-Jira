export const POSITION_STEP = 1000;
export const MIN_POSITION_GAP = 0.0001;

/**
 * Compute fractional position between two adjacent items.
 * Enables O(1) drag-and-drop updates without re-indexing the entire column.
 */
export const calculatePosition = (
  prevPosition: number | null,
  nextPosition: number | null,
): { position: number; needsRebalance: boolean } => {
  if (prevPosition === null && nextPosition === null) {
    return { position: POSITION_STEP, needsRebalance: false };
  }
  if (prevPosition === null && nextPosition !== null) {
    return {
      position: nextPosition / 2,
      needsRebalance: nextPosition / 2 < MIN_POSITION_GAP,
    };
  }
  if (prevPosition !== null && nextPosition === null) {
    return { position: prevPosition + POSITION_STEP, needsRebalance: false };
  }
  const position = (prevPosition! + nextPosition!) / 2;
  const gap = Math.abs(nextPosition! - prevPosition!);
  return { position, needsRebalance: gap < MIN_POSITION_GAP };
};
