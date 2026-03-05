# Activity Ingestion API Documentation

## Base URL
`http://localhost:3000`

## Health Endpoint
### GET /health
Checks API service readiness.

**Response (200):**
```json
{
  "status": "ok"
}
```

## Ingestion Endpoint
### POST /api/v1/activities
Ingests a user activity event and publishes it to RabbitMQ for asynchronous processing.

### Request Body
```json
{
  "userId": "a1b2c3d4-e5f6-4890-9234-567890abcdef",
  "eventType": "user_login",
  "timestamp": "2023-10-27T10:00:00Z",
  "payload": {
    "ipAddress": "192.168.1.1",
    "device": "desktop",
    "browser": "Chrome"
  }
}
```

### Validation Rules
- `userId`: required, UUID string
- `eventType`: required, non-empty string
- `timestamp`: required, valid ISO-8601 UTC format (`YYYY-MM-DDTHH:mm:ss(.SSS)Z`)
- `payload`: required, JSON object (not array/null)

### Responses
#### 202 Accepted
```json
{
  "message": "Activity accepted for asynchronous processing."
}
```

#### 400 Bad Request
```json
{
  "error": "Bad Request",
  "message": "Invalid request payload.",
  "details": [
    "'userId' must be a valid UUID string."
  ]
}
```

#### 429 Too Many Requests
Headers:
- `Retry-After`: number of seconds until next allowed request

Body:
```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded. Try again in 12 seconds."
}
```

#### 503 Service Unavailable
```json
{
  "error": "Service Unavailable",
  "message": "Unable to queue activity event at this time."
}
```

## Rate Limit Policy
- 50 requests per 60 seconds per client IP address.
- Implemented as sliding-window middleware in API service.
