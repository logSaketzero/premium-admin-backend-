const { createClient } = require("redis");

let redisClient;

const buildRedisUrl = () => {
  const host = process.env.REDIS_HOST || "127.0.0.1";
  const port = process.env.REDIS_PORT || "6379";
  const password = process.env.REDIS_PASSWORD;
  // Own database number on a shared Redis (Premium dev sits next to Playcode), so their keys never mix
  const db = /^\d+$/.test(String(process.env.REDIS_DB || "")) ? `/${process.env.REDIS_DB}` : "";

  if (password) {
    return `redis://:${encodeURIComponent(password)}@${host}:${port}${db}`;
  }

  return `redis://${host}:${port}${db}`;
};

const connectRedis = async () => {
  if (redisClient?.isOpen) {
    return redisClient;
  }

  redisClient = createClient({
    url: buildRedisUrl(),
    socket: {
      connectTimeout: 5000,
      reconnectStrategy: false
    },
    disableOfflineQueue: true
  });

  redisClient.on("error", (error) => {
    console.error("Redis error:", error.message);
  });

  try {
    await redisClient.connect();
    console.log("Redis connected successfully");
    return redisClient;
  } catch (error) {
    console.error("Redis connection failed:", error.message);
    redisClient = null;
    return null;
  }
};

const getRedisClient = () => {
  return redisClient;
};

module.exports = {
  connectRedis,
  getRedisClient
};
