require("dotenv").config();

const amqp = require("amqplib");
const mongoose = require("mongoose");
const ActivityModel = require("./models/activityModel");
const { createActivityProcessor } = require("./services/activityProcessor");

const QUEUE_NAME = "user_activities";

async function connectDatabase(databaseUrl) {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured");
  }

  await mongoose.connect(databaseUrl);
}

async function handleMessage({ channel, message, processor }) {
  if (!message) {
    return;
  }

  try {
    const content = message.content.toString("utf8");
    const activity = JSON.parse(content);

    await processor.processActivity(activity);
    console.log("Processed activity event", {
      userId: activity.userId,
      eventType: activity.eventType,
      timestamp: activity.timestamp
    });
    channel.ack(message);
  } catch (error) {
    console.error("Failed to process message", error);

    if (error instanceof SyntaxError) {
      channel.ack(message);
      return;
    }

    channel.nack(message, false, true);
  }
}

async function startWorker({ rabbitUrl = process.env.RABBITMQ_URL, databaseUrl = process.env.DATABASE_URL } = {}) {
  if (!rabbitUrl) {
    throw new Error("RABBITMQ_URL is not configured");
  }

  await connectDatabase(databaseUrl);

  const processor = createActivityProcessor({ ActivityModel });
  const connection = await amqp.connect(rabbitUrl);
  const channel = await connection.createChannel();

  await channel.assertQueue(QUEUE_NAME, { durable: true });
  channel.prefetch(10);

  await channel.consume(QUEUE_NAME, async (message) => {
    await handleMessage({ channel, message, processor });
  });

  console.log("Consumer is running and waiting for messages...");

  const shutdown = async () => {
    console.log("Shutting down consumer...");
    await channel.close();
    await connection.close();
    await mongoose.disconnect();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

if (require.main === module) {
  startWorker().catch((error) => {
    console.error("Failed to start consumer", error);
    process.exit(1);
  });
}

module.exports = {
  startWorker,
  handleMessage,
  connectDatabase,
  QUEUE_NAME
};
