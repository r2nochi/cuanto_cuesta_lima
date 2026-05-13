export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export function randomDelayMs(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export async function jitter(min: number, max: number): Promise<void> {
  await sleep(randomDelayMs(min, max));
}
