// Other people who opened your link. Shared by server and client.
export const LEVELS = [0, 3, 10, 30];

// "Show all" on the long tables opens from this level.
export const UNLOCK_LEVEL = 2;

export function levelFor(clicks: number) {
  return LEVELS.filter((need) => clicks >= need).length;
}

export function nextNeed(level: number) {
  return LEVELS[level] ?? null;
}

export type Me = {
  address: string;
  level: number;
  clicks: number;
  next: number | null;
};
