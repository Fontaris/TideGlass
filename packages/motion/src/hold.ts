const HOLD = 150;

export const held = (at: number, moved: boolean): boolean => moved || performance.now() - at >= HOLD;
