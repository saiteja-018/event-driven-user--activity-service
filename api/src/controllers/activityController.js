const ISO_8601_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validateActivityPayload(body) {
  const errors = [];

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return ["Request body must be a valid JSON object."];
  }

  const { userId, eventType, timestamp, payload } = body;

  if (typeof userId !== "string" || userId.trim().length === 0) {
    errors.push("'userId' must be a non-empty string.");
  } else if (!UUID_REGEX.test(userId.trim())) {
    errors.push("'userId' must be a valid UUID string.");
  }

  if (typeof eventType !== "string" || eventType.trim().length === 0) {
    errors.push("'eventType' must be a non-empty string.");
  }

  if (typeof timestamp !== "string" || !ISO_8601_REGEX.test(timestamp) || Number.isNaN(Date.parse(timestamp))) {
    errors.push("'timestamp' must be a valid ISO-8601 UTC string.");
  }

  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    errors.push("'payload' must be a JSON object.");
  }

  return errors;
}

function createActivityController({ publisher }) {
  if (!publisher || typeof publisher.publishActivity !== "function") {
    throw new Error("publisher with publishActivity(activity) is required");
  }

  async function ingestActivity(req, res) {
    const validationErrors = validateActivityPayload(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        error: "Bad Request",
        message: "Invalid request payload.",
        details: validationErrors
      });
    }

    try {
      await publisher.publishActivity(req.body);
      return res.status(202).json({
        message: "Activity accepted for asynchronous processing."
      });
    } catch (error) {
      return res.status(503).json({
        error: "Service Unavailable",
        message: "Unable to queue activity event at this time."
      });
    }
  }

  return { ingestActivity };
}

module.exports = {
  createActivityController,
  validateActivityPayload
};
