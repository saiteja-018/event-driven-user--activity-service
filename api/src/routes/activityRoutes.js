const express = require("express");

function createActivityRoutes({ controller }) {
  const router = express.Router();

  router.post("/activities", controller.ingestActivity);

  return router;
}

module.exports = { createActivityRoutes };
