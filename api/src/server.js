require("dotenv").config();

const { createApp } = require("./app");
const { RabbitMqPublisher } = require("./services/rabbitmqPublisher");

async function startServer() {
  const port = Number(process.env.API_PORT || 3000);
  const publisher = new RabbitMqPublisher();

  try {
    await publisher.connect();

    const app = createApp({ publisher });
    const server = app.listen(port, () => {
      console.log(`API service listening on port ${port}`);
    });

    const shutdown = async () => {
      console.log("Shutting down API service...");
      server.close(async () => {
        await publisher.close();
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error("Failed to start API service", error);
    process.exit(1);
  }
}

startServer();
