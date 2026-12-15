const { getRedisClient } = require("../config/redis");

const clearUpcomingMatchesCache = async () => {
  const redisClient = getRedisClient();

  if (!redisClient?.isOpen) {
    return;
  }

  try {
    const keys = await redisClient.keys("manage_match:upcoming_matches:*");
    if (keys.length) {
      await redisClient.del(keys);
      console.log("Redis upcoming matches cache cleared successfully");
    }
  } catch (error) {
    console.error("Failed to clear upcoming matches cache:", error.message);
  }
};

module.exports = {
  clearUpcomingMatchesCache
};
