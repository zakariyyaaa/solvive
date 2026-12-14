import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { levelFor, nextNeed, type Me } from "./levelRules";

// Each click is kept as two keyed hashes, the visitor's cookie id and their
// IP, so one person counts once however many times they open the link.
//
// Deployed, the store is Upstash Redis over its REST API (Vercel's filesystem
// doesn't persist). Without Redis credentials a JSON file under .data/ stands
// in, which is all a local run needs.

type Store = {
  signIn(address: string): Promise<void>;
  recordClick(referrer: string, visitor: string, ip: string): Promise<boolean>;
  clicks(address: string): Promise<number>;
};

// Vercel's Upstash integration names its variables KV_*; a database made on
// upstash.com names them UPSTASH_REDIS_REST_*.
export function redisConfig() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

const key = {
  account: (a: string) => `solvive:account:${a}`,
  visitors: (a: string) => `solvive:visitors:${a}`,
  ips: (a: string) => `solvive:ips:${a}`,
};

// One script, so the check and the add can't interleave with another click.
const RECORD_CLICK = `
if redis.call('EXISTS', KEYS[1]) == 0 then return 0 end
if redis.call('SISMEMBER', KEYS[2], ARGV[1]) == 1 then return 0 end
if redis.call('SISMEMBER', KEYS[3], ARGV[2]) == 1 then return 0 end
redis.call('SADD', KEYS[2], ARGV[1])
redis.call('SADD', KEYS[3], ARGV[2])
return 1`;

function redisStore({ url, token }: { url: string; token: string }): Store {
  async function command<T>(...args: (string | number)[]): Promise<T> {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(args),
      cache: "no-store",
    });
    const body = (await res.json()) as { result?: T; error?: string };
    if (!res.ok || body.error)
      throw new Error(body.error ?? `Redis ${res.status}`);
    return body.result as T;
  }
  return {
    async signIn(address) {
      await command("SET", key.account(address), Date.now(), "NX");
    },
    async recordClick(referrer, visitor, ip) {
      const added = await command<number>(
        "EVAL",
        RECORD_CLICK,
        3,
        key.account(referrer),
        key.visitors(referrer),
        key.ips(referrer),
        visitor,
        ip,
      );
      return added === 1;
    },
    clicks: (address) => command<number>("SCARD", key.visitors(address)),
  };
}

type Account = { joinedAt: number; visitors: string[]; ips: string[] };
// Vercel's deploy folder is read-only, so without Redis a deployment writes to
// /tmp instead: sign-in keeps working, but levels reset with each instance.
const FILE = process.env.VERCEL
  ? path.join(tmpdir(), "solvive-levels.json")
  : path.join(process.cwd(), ".data", "levels.json");

function fileStore(): Store {
  async function load(): Promise<Record<string, Account>> {
    try {
      return JSON.parse(await readFile(FILE, "utf8"));
    } catch {
      return {};
    }
  }
  async function save(store: Record<string, Account>) {
    await mkdir(path.dirname(FILE), { recursive: true });
    await writeFile(FILE, JSON.stringify(store, null, 2));
  }
  return {
    async signIn(address) {
      const store = await load();
      if (store[address]) return;
      store[address] = { joinedAt: Date.now(), visitors: [], ips: [] };
      await save(store);
    },
    async recordClick(referrer, visitor, ip) {
      const store = await load();
      const account = store[referrer];
      if (!account) return false;
      if (account.visitors.includes(visitor) || account.ips.includes(ip))
        return false;
      account.visitors.push(visitor);
      account.ips.push(ip);
      await save(store);
      return true;
    },
    async clicks(address) {
      return (await load())[address]?.visitors.length ?? 0;
    },
  };
}

function store(): Store {
  const redis = redisConfig();
  return redis ? redisStore(redis) : fileStore();
}

export const signIn = (address: string) => store().signIn(address);

export const recordClick = (referrer: string, visitor: string, ip: string) =>
  store().recordClick(referrer, visitor, ip);

export async function me(address: string): Promise<Me> {
  const clicks = await store().clicks(address);
  const level = levelFor(clicks);
  return { address, level, clicks, next: nextNeed(level) };
}
