const { createActivityProcessor } = require("../src/services/activityProcessor");
const { handleMessage } = require("../src/worker");

describe("activityProcessor", () => {
  test("valid activity is inserted into database model", async () => {
    const createMock = jest.fn().mockResolvedValue({ _id: "db-id" });
    const processor = createActivityProcessor({
      ActivityModel: { create: createMock }
    });

    const activity = {
      userId: "a1b2c3d4-e5f6-4890-9234-567890abcdef",
      eventType: "user_login",
      timestamp: "2023-10-27T10:00:00Z",
      payload: { key: "value" }
    };

    await processor.processActivity(activity);

    expect(createMock).toHaveBeenCalledTimes(1);
    const insertedRecord = createMock.mock.calls[0][0];
    expect(insertedRecord.userId).toBe(activity.userId);
    expect(insertedRecord.eventType).toBe(activity.eventType);
    expect(insertedRecord.payload).toEqual(activity.payload);
    expect(insertedRecord.id).toBeDefined();
    expect(insertedRecord.timestamp).toBeInstanceOf(Date);
    expect(insertedRecord.processedAt).toBeInstanceOf(Date);
  });

  test("invalid activity throws and does not insert", async () => {
    const createMock = jest.fn();
    const processor = createActivityProcessor({
      ActivityModel: { create: createMock }
    });

    await expect(
      processor.processActivity({
        userId: "",
        eventType: "event",
        timestamp: "2023-10-27T10:00:00Z",
        payload: {}
      })
    ).rejects.toThrow("userId");

    expect(createMock).not.toHaveBeenCalled();
  });
});

describe("worker message handling", () => {
  test("acks message after successful processing", async () => {
    const ack = jest.fn();
    const nack = jest.fn();

    const channel = { ack, nack };
    const message = {
      content: Buffer.from(
        JSON.stringify({
          userId: "a1b2c3d4-e5f6-4890-9234-567890abcdef",
          eventType: "user_login",
          timestamp: "2023-10-27T10:00:00Z",
          payload: {}
        })
      )
    };

    const processor = { processActivity: jest.fn().mockResolvedValue(undefined) };

    await handleMessage({ channel, message, processor });

    expect(processor.processActivity).toHaveBeenCalledTimes(1);
    expect(ack).toHaveBeenCalledWith(message);
    expect(nack).not.toHaveBeenCalled();
  });

  test("invalid json is acked to avoid poison message loops", async () => {
    const ack = jest.fn();
    const nack = jest.fn();

    const channel = { ack, nack };
    const message = { content: Buffer.from("{invalid-json") };
    const processor = { processActivity: jest.fn() };

    await handleMessage({ channel, message, processor });

    expect(ack).toHaveBeenCalledWith(message);
    expect(nack).not.toHaveBeenCalled();
  });

  test("processing failure is nacked with requeue", async () => {
    const ack = jest.fn();
    const nack = jest.fn();

    const channel = { ack, nack };
    const message = {
      content: Buffer.from(
        JSON.stringify({
          userId: "a1b2c3d4-e5f6-4890-9234-567890abcdef",
          eventType: "user_login",
          timestamp: "2023-10-27T10:00:00Z",
          payload: {}
        })
      )
    };

    const processor = {
      processActivity: jest.fn().mockRejectedValue(new Error("db failed"))
    };

    await handleMessage({ channel, message, processor });

    expect(ack).not.toHaveBeenCalled();
    expect(nack).toHaveBeenCalledWith(message, false, true);
  });
});
