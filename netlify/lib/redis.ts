import { Redis } from "@upstash/redis";

const memory = new Map<string, { value: string; expires: number }>();

function memoryGet(key: string): string | null {
  const row = memory.get(key);
  if (!row) return null;
  if (Date.now() > row.expires) {
    memory.delete(key);
    return null;
  }
  return row.value;
}

function memorySet(key: string, value: string, ttlSeconds: number) {
  memory.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
}

function redis() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export async function cacheGet(key: string): Promise<string | null> {
  const r = redis();
  if (!r) return memoryGet(key);
  const value = await r.get<string>(key);
  return value ?? null;
}

export async function cacheSet(
  key: string,
  value: string,
  ttlSeconds: number,
): Promise<void> {
  const r = redis();
  if (!r) {
    memorySet(key, value, ttlSeconds);
    return;
  }
  await r.set(key, value, { ex: ttlSeconds });
}

export async function incrWithTtl(
  key: string,
  ttlSeconds: number,
): Promise<number> {
  const r = redis();
  if (!r) {
    const current = Number(memoryGet(key) ?? "0") + 1;
    memorySet(key, String(current), ttlSeconds);
    return current;
  }
  const count = await r.incr(key);
  if (count === 1) await r.expire(key, ttlSeconds);
  return count;
}

export async function seenOnce(key: string, ttlSeconds: number): Promise<boolean> {
  const r = redis();
  if (!r) {
    if (memoryGet(key)) return true;
    memorySet(key, "1", ttlSeconds);
    return false;
  }
  const created = await r.set(key, "1", { nx: true, ex: ttlSeconds });
  return created === null;
}
