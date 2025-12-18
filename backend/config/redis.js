const redis = require('redis');

let redisClient = null;

const createRedisClient = async () => {
  try {
    const client = redis.createClient({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD || undefined,
      db: parseInt(process.env.REDIS_DB) || 0,
      socket: {
        reconnectStrategy: (retries) => {
          const delay = Math.min(retries * 50, 500);
          return delay;
        },
      },
      legacyMode: false,
    });

    client.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });

    client.on('connect', () => {
      console.log('✓ Redis connected successfully');
    });

    client.on('reconnecting', () => {
      console.log('⟳ Redis reconnecting...');
    });

    await client.connect();
    redisClient = client;
    return client;
  } catch (error) {
    console.error('✗ Failed to connect Redis:', error);
    throw error;
  }
};

const getRedisClient = () => {
  if (!redisClient) {
    throw new Error('Redis client not initialized. Call createRedisClient first.');
  }
  return redisClient;
};

const closeRedisClient = async () => {
  if (redisClient) {
    await redisClient.quit();
    console.log('✓ Redis disconnected');
  }
};

// Cache utilities
const cacheSet = async (key, value, expirySeconds = 3600) => {
  try {
    const client = getRedisClient();
    await client.setEx(key, expirySeconds, JSON.stringify(value));
  } catch (error) {
    console.error('Cache set error:', error);
    // Don't throw - cache failures shouldn't break the app
  }
};

const cacheGet = async (key) => {
  try {
    const client = getRedisClient();
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error('Cache get error:', error);
    return null;
  }
};

const cacheDelete = async (key) => {
  try {
    const client = getRedisClient();
    await client.del(key);
  } catch (error) {
    console.error('Cache delete error:', error);
  }
};

const cacheClear = async (pattern = '*') => {
  try {
    const client = getRedisClient();
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(keys);
    }
  } catch (error) {
    console.error('Cache clear error:', error);
  }
};

module.exports = {
  createRedisClient,
  getRedisClient,
  closeRedisClient,
  cacheSet,
  cacheGet,
  cacheDelete,
  cacheClear,
};
