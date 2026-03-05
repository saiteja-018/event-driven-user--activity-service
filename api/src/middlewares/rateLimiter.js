function createRateLimiter({
  windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 60000),
  maxRequests = Number(process.env.RATE_LIMIT_MAX_REQUESTS || 50),
  now = () => Date.now()
} = {}) {
  const requestLogByIp = new Map();

  return function rateLimiter(req, res, next) {
    const ip =
      req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
      req.ip ||
      req.connection?.remoteAddress ||
      "unknown";

    const currentTime = now();
    const windowStart = currentTime - windowMs;

    const timestamps = requestLogByIp.get(ip) || [];
    const recentRequests = timestamps.filter((timestamp) => timestamp > windowStart);

    if (recentRequests.length >= maxRequests) {
      const oldestInWindow = recentRequests[0];
      const retryAfterMs = Math.max(windowMs - (currentTime - oldestInWindow), 0);
      const retryAfterSeconds = Math.ceil(retryAfterMs / 1000);

      res.set("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        error: "Too Many Requests",
        message: `Rate limit exceeded. Try again in ${retryAfterSeconds} seconds.`
      });
    }

    recentRequests.push(currentTime);
    requestLogByIp.set(ip, recentRequests);

    return next();
  };
}

module.exports = { createRateLimiter };
