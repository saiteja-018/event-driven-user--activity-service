const { v4: uuidv4 } = require("uuid");

function validateIncomingActivity(activity) {
  if (!activity || typeof activity !== "object" || Array.isArray(activity)) {
    throw new Error("Activity must be a valid JSON object");
  }

  const { userId, eventType, timestamp, payload } = activity;

  if (typeof userId !== "string" || userId.trim().length === 0) {
    throw new Error("Invalid activity: userId must be a non-empty string");
  }

  if (typeof eventType !== "string" || eventType.trim().length === 0) {
    throw new Error("Invalid activity: eventType must be a non-empty string");
  }

  if (typeof timestamp !== "string" || Number.isNaN(Date.parse(timestamp))) {
    throw new Error("Invalid activity: timestamp must be a valid ISO-8601 string");
  }

  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Invalid activity: payload must be an object");
  }
}

function createActivityProcessor({ ActivityModel }) {
  if (!ActivityModel || typeof ActivityModel.create !== "function") {
    throw new Error("ActivityModel with create() is required");
  }

  async function processActivity(activity) {
    validateIncomingActivity(activity);

    const persistedActivity = {
      id: uuidv4(),
      userId: activity.userId,
      eventType: activity.eventType,
      timestamp: new Date(activity.timestamp),
      processedAt: new Date(),
      payload: activity.payload
    };

    return ActivityModel.create(persistedActivity);
  }

  return {
    processActivity
  };
}

module.exports = {
  createActivityProcessor,
  validateIncomingActivity
};
