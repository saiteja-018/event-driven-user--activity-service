const request = require("supertest");
const { createApp } = require("../src/app");

describe("POST /api/v1/activities", () => {
  const validPayload = {
    userId: "a1b2c3d4-e5f6-4890-9234-567890abcdef",
    eventType: "user_login",
    timestamp: "2023-10-27T10:00:00Z",
    payload: {
      ipAddress: "192.168.1.1",
      device: "desktop",
      browser: "Chrome"
    }
  };

  test("returns 202 and publishes activity for valid payload", async () => {
    const publisher = {
      publishActivity: jest.fn().mockResolvedValue(undefined)
    };

    const app = createApp({ publisher });

    const response = await request(app)
      .post("/api/v1/activities")
      .send(validPayload);

    expect(response.status).toBe(202);
    expect(publisher.publishActivity).toHaveBeenCalledTimes(1);
    expect(publisher.publishActivity).toHaveBeenCalledWith(validPayload);
  });

  test("returns 400 for invalid payload", async () => {
    const publisher = {
      publishActivity: jest.fn().mockResolvedValue(undefined)
    };

    const app = createApp({ publisher });

    const response = await request(app).post("/api/v1/activities").send({
      userId: "not-a-uuid",
      eventType: "",
      timestamp: "not-a-date",
      payload: null
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Bad Request");
    expect(response.body.details.length).toBeGreaterThan(0);
    expect(publisher.publishActivity).not.toHaveBeenCalled();
  });

  test("returns 429 and Retry-After header when rate limit is exceeded", async () => {
    const publisher = {
      publishActivity: jest.fn().mockResolvedValue(undefined)
    };

    const app = createApp({
      publisher,
      rateLimiterOptions: { windowMs: 60000, maxRequests: 2, now: (() => {
        let t = 0;
        return () => {
          t += 1000;
          return t;
        };
      })() }
    });

    await request(app).post("/api/v1/activities").send(validPayload);
    await request(app).post("/api/v1/activities").send(validPayload);

    const limitedResponse = await request(app)
      .post("/api/v1/activities")
      .send(validPayload);

    expect(limitedResponse.status).toBe(429);
    expect(limitedResponse.headers["retry-after"]).toBeDefined();
  });

  test("returns 503 when message queue publish fails", async () => {
    const publisher = {
      publishActivity: jest.fn().mockRejectedValue(new Error("rabbit down"))
    };

    const app = createApp({ publisher });

    const response = await request(app)
      .post("/api/v1/activities")
      .send(validPayload);

    expect(response.status).toBe(503);
  });
});
