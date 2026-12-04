/** Area tiles: timing shared by the renderer and the client driver (kept apart so the driver bundle stays tiny). */

/** Loop length shared by every tile, so the combined grid GIF loops seamlessly too. */
export const CYCLE_MS = 8000;
/** Rewind window shared by every tile (loop time). */
export const R0 = 0.88;
export const R1 = 0.95;
