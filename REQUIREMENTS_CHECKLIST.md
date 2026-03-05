# Core Requirements Checklist

Status: all 15 core requirements are satisfied in this repository.

1. **POST /api/v1/activities accepts required fields and types** — ✅
   - Validation implemented in `api/src/controllers/activityController.js`.

2. **Returns 202 Accepted on successful validation + queueing** — ✅
   - Controller response in `api/src/controllers/activityController.js`.

3. **Returns 400 with descriptive errors on invalid input** — ✅
   - Validation errors returned in `api/src/controllers/activityController.js`.

4. **Publishes JSON message to RabbitMQ queue `user_activities`** — ✅
   - Queue + publish logic in `api/src/services/rabbitmqPublisher.js`.

5. **IP-based rate limiting: 50 requests/minute** — ✅
   - Middleware in `api/src/middlewares/rateLimiter.js` using env defaults 60000/50.

6. **429 + Retry-After on limit exceed** — ✅
   - Implemented in `api/src/middlewares/rateLimiter.js`.

7. **Separate consumer consumes queue with proper ACK** — ✅
   - Consumer worker with `channel.ack(message)` in `consumer/src/worker.js`.

8. **Consumer parses and stores message in DB** — ✅
   - Parsing + processing in `consumer/src/worker.js` and `consumer/src/services/activityProcessor.js`.

9. **Schema includes id, userId, eventType, timestamp, processedAt, payload** — ✅
   - Mongoose schema in `consumer/src/models/activityModel.js`.

10. **Runnable via single docker-compose up command** — ✅
   - Full stack orchestration in `docker-compose.yml`.

11. **Sensitive configuration managed via env vars** — ✅
   - Compose/env wiring in `docker-compose.yml` and `.env.example`.

12. **API tests for validation + RabbitMQ publishing logic** — ✅
   - Tests in `api/tests/activityRoutes.test.js`.

13. **Consumer tests for parsing, processing, DB insertion logic** — ✅
   - Tests in `consumer/tests/activityProcessor.test.js`.

14. **Comprehensive README (setup/run/test/endpoints/architecture decisions)** — ✅
   - Documented in `README.md`.

15. **API documentation in API_DOCS.md or OpenAPI** — ✅
   - Documented in `API_DOCS.md`.

## Validation Snapshot

- Local unit tests: passing for both `api` and `consumer`.
- Docker in-container tests: passing for both services.
- End-to-end smoke test: `POST /api/v1/activities` returns 202 and record persists to MongoDB.

## Notes for Submission

- Add actual RabbitMQ UI screenshots as required by the assignment before final submission.
- Push this repository to a public GitHub repo and include that link in your submission form.