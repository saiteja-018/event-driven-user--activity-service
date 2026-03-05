const amqp = require("amqplib");

const QUEUE_NAME = "user_activities";

class RabbitMqPublisher {
  constructor({ rabbitUrl = process.env.RABBITMQ_URL } = {}) {
    this.rabbitUrl = rabbitUrl;
    this.connection = null;
    this.channel = null;
  }

  async connect() {
    if (!this.rabbitUrl) {
      throw new Error("RABBITMQ_URL is not configured");
    }

    if (this.connection && this.channel) {
      return;
    }

    this.connection = await amqp.connect(this.rabbitUrl);
    this.channel = await this.connection.createChannel();
    await this.channel.assertQueue(QUEUE_NAME, { durable: true });
  }

  async publishActivity(activity) {
    if (!this.channel) {
      await this.connect();
    }

    const payloadBuffer = Buffer.from(JSON.stringify(activity));
    const published = this.channel.sendToQueue(QUEUE_NAME, payloadBuffer, {
      persistent: true,
      contentType: "application/json"
    });

    if (!published) {
      throw new Error("Failed to publish message to RabbitMQ");
    }
  }

  async close() {
    if (this.channel) {
      await this.channel.close();
      this.channel = null;
    }

    if (this.connection) {
      await this.connection.close();
      this.connection = null;
    }
  }
}

module.exports = {
  RabbitMqPublisher,
  QUEUE_NAME
};
