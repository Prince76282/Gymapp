import "./env";
import { createClient, RedisClientType } from "redis";

let redisClient: RedisClientType | null = null;
let redisAvailable = false;
let connectionAttempted = false;

const REDIS_URL = process.env.REDIS_URL;

export const getRedisClient = async (): Promise<RedisClientType | null> => {
  // If no REDIS_URL configured, skip Redis entirely
  if (!REDIS_URL) {
    return null;
  }

  // If already connected, return it
  if (redisClient && redisClient.isOpen) {
    return redisClient;
  }

  // If we already tried and failed, don't retry on every request
  if (connectionAttempted && !redisAvailable) {
    return null;
  }

  connectionAttempted = true;

  try {
    redisClient = createClient({
      url: REDIS_URL,
      socket: {
        connectTimeout: 5000,
        reconnectStrategy: (retries) => {
          if (retries > 3) {
            redisAvailable = false;
            console.warn("Redis: Max reconnection attempts reached — running without cache");
            return false; // stop reconnecting
          }
          return Math.min(retries * 200, 2000);
        },
      },
    }) as RedisClientType;

    redisClient.on("error", (err: Error) => {
      if (redisAvailable) {
        console.warn("Redis connection lost — running without cache:", err.message);
      }
      redisAvailable = false;
    });

    redisClient.on("connect", () => {
      redisAvailable = true;
      console.log("Connected to Redis");
    });

    redisClient.on("reconnecting", () => {
      console.log("Redis reconnecting...");
    });

    await redisClient.connect();
    redisAvailable = true;
    return redisClient;
  } catch (err: any) {
    redisAvailable = false;
    console.warn("Redis unavailable — running without cache:", err.message);
    redisClient = null;
    return null;
  }
};

export const disconnectRedis = async (): Promise<void> => {
  if (redisClient && redisClient.isOpen) {
    await redisClient.quit();
    redisClient = null;
    redisAvailable = false;
  }
};

export const cacheGet = async (key: string): Promise<string | null> => {
  try {
    const client = await getRedisClient();
    if (!client) return null;
    return await client.get(key);
  } catch {
    return null;
  }
};

export const cacheSet = async (
  key: string,
  value: string,
  expirationSeconds?: number,
): Promise<void> => {
  try {
    const client = await getRedisClient();
    if (!client) return;
    if (expirationSeconds) {
      await client.setEx(key, expirationSeconds, value);
    } else {
      await client.set(key, value);
    }
  } catch {
    // silently skip cache write
  }
};

export const cacheDelete = async (key: string): Promise<void> => {
  try {
    const client = await getRedisClient();
    if (!client) return;
    await client.del(key);
  } catch {
    // silently skip cache delete
  }
};
