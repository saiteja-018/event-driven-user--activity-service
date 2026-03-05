const express = require("express");
const { createRateLimiter } = require("./middlewares/rateLimiter");
const { createActivityController } = require("./controllers/activityController");
const { createActivityRoutes } = require("./routes/activityRoutes");

function createApp({ publisher, rateLimiterOptions } = {}) {
  const app = express();

  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  const rateLimiter = createRateLimiter(rateLimiterOptions);
  const controller = createActivityController({ publisher });

  app.use("/api/v1", rateLimiter, createActivityRoutes({ controller }));

  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({
        error: "Bad Request",
        message: "Invalid JSON payload."
      });
    }

    return res.status(500).json({
      error: "Internal Server Error",
      message: "Unexpected server error."
    });
  });

  return app;
}

module.exports = { createApp };
