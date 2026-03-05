# Event-Driven User Activity Service

Event-driven microservice system for ingesting user activity events, queuing them via RabbitMQ, processing asynchronously with a worker, and persisting them to MongoDB.

## Architecture Overview
- **API service (`api`)**: validates incoming requests, enforces IP-based rate limiting, and publishes to RabbitMQ queue `user_activities`.
- **Consumer service (`consumer`)**: consumes queue messages, parses/validates payloads, stores processed events in MongoDB, and performs ACK/NACK handling.
- **RabbitMQ**: durable queue and persistent message delivery.
- **MongoDB**: stores processed activity events with processing metadata.

## Tech Stack
- Node.js + Express
- RabbitMQ (`amqplib`)
- MongoDB + Mongoose
- Jest + Supertest
- Docker + Docker Compose

## Project Structure
```text
/event-tracker
├── api/
│   ├── src/
│   │   ├── controllers/activityController.js
│   │   ├── middlewares/rateLimiter.js
│   │   ├── routes/activityRoutes.js
│   │   ├── services/rabbitmqPublisher.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/activityRoutes.test.js
│   ├── Dockerfile
│   └── package.json
├── consumer/
│   ├── src/
│   │   ├── models/activityModel.js
│   │   ├── services/activityProcessor.js
│   │   └── worker.js
│   ├── tests/activityProcessor.test.js
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── .env.example
├── README.md
└── API_DOCS.md
```

## Setup
1. Ensure Docker Desktop is installed and running.
2. Clone this repository.
3. Copy environment template:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

## Run (One Command)
```bash
docker-compose up --build
```

To run detached:

```bash
docker-compose up --build -d
```

Services:
- API: `http://localhost:3000`
- RabbitMQ management UI: `http://localhost:15672` (guest / guest)
- RabbitMQ AMQP: `localhost:5672`
- MongoDB: `localhost:27017`

## API Usage
### Health Check
```bash
curl http://localhost:3000/health
```

### Ingest Activity
```bash
curl -X POST http://localhost:3000/api/v1/activities \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "a1b2c3d4-e5f6-4890-9234-567890abcdef",
    "eventType": "user_login",
    "timestamp": "2023-10-27T10:00:00Z",
    "payload": {
      "ipAddress": "192.168.1.1",
      "device": "desktop",
      "browser": "Chrome"
    }
  }'
```

Expected success response: `202 Accepted`.

## Rate Limiting
- Limit: **50 requests / 60 seconds / IP**
- Exceeded limit returns `429 Too Many Requests`
- `Retry-After` header indicates seconds until requests are allowed again

## Data Model (MongoDB)
Stored activity document fields:
- `id` (UUID, unique)
- `userId` (string)
- `eventType` (string)
- `timestamp` (original event time)
- `processedAt` (worker processing time)
- `payload` (flexible JSON object)
- plus `createdAt` and `updatedAt` from Mongoose timestamps

## Running Tests
Run all service tests from project root:
```bash
npm run test:all
```

Run all tests inside Docker containers:
```bash
npm run test:all:docker
```

Local (without Docker):
```bash
cd api && npm install && npm test
cd ../consumer && npm install && npm test
```

With Docker Compose (containers running):
```bash
docker-compose exec api npm test
docker-compose exec consumer npm test
```

## Environment Variables
Copy `.env.example` to `.env` and adjust values as needed.

| Variable | Description | Default |
|---|---|---|
| `RABBITMQ_DEFAULT_USER` | RabbitMQ default username | `guest` |
| `RABBITMQ_DEFAULT_PASS` | RabbitMQ default password | `guest` |
| `MONGO_ROOT_USERNAME` | MongoDB root username | `user` |
| `MONGO_ROOT_PASSWORD` | MongoDB root password | `password` |
| `MONGO_DATABASE` | MongoDB database name | `activity_db` |
| `RABBITMQ_URL` | RabbitMQ URL for local/non-Docker runs | `amqp://guest:guest@localhost:5672` |
| `DATABASE_URL` | MongoDB URL for local/non-Docker runs | `mongodb://user:password@localhost:27017/activity_db?authSource=admin` |
| `RABBITMQ_URL_DOCKER` | RabbitMQ URL used by Docker containers | `amqp://guest:guest@rabbitmq:5672` |
| `DATABASE_URL_DOCKER` | MongoDB URL used by Docker containers | `mongodb://user:password@database:27017/activity_db?authSource=admin` |
| `API_PORT` | API container port | `3000` |
| `RATE_LIMIT_WINDOW_MS` | Rate limiter time window | `60000` |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per IP in window | `50` |

## Error Handling Highlights
- API:
  - `400` for malformed/invalid input
  - `429` for rate-limit violations with `Retry-After`
  - `503` for RabbitMQ publish failures
- Consumer:
  - ACK on successful processing
  - ACK malformed JSON to avoid poison-message infinite retries
  - NACK with requeue on transient processing/database failures

## Architecture Decisions
- RabbitMQ is used to decouple ingestion from persistence for resilience and burst handling.
- Durable queue + persistent messages improve reliability across broker restarts.
- Sliding-window IP rate limiting balances abuse protection and fairness.
- Consumer performs final validation before persistence to protect DB integrity.

## Requirements Checklist
See `REQUIREMENTS_CHECKLIST.md` for a direct mapping of all 15 core requirements to implementation evidence.

## Evidence Screenshots

### RabbitMQ
Login Page:

![RabbitMQ Login](docs/screenshots/rabbitmq/rabbitmq-login.png)

Overview Page:

![RabbitMQ Overview](docs/screenshots/rabbitmq/rabbitmq-overview.png)

### Run Output (To Add)
Docker Compose Status:

![Compose PS](docs/screenshots/run-output/compose-ps.png)

All Tests Passing:

![All Tests Pass](docs/screenshots/run-output/tests-pass.png)

API `POST /api/v1/activities` 202 Response:

![API 202 Accepted](docs/screenshots/run-output/api-202.png)

Consumer Message Processing Logs:

![Consumer Logs](docs/screenshots/run-output/consumer-logs.png)

MongoDB Persistence Verification:

![Mongo Verification](docs/screenshots/run-output/mongo-verification.png)
