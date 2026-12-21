import { afterEach, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";

const getHealthReport = vi.hoisted(() => vi.fn());

vi.mock("../../src/backend/services/health.js", () => ({ getHealthReport }));

import { healthHandler } from "../../src/backend/api/health.js";

const app = express().get("/health", healthHandler);

afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

describe("health failure logging", () => {
  it("returns a healthy report without a failure log", async () => {
    const report = {
      status: "healthy",
      version: "test",
      timestamp: "2026-01-01T00:00:00.000Z",
      checks: { api: "healthy", database: "healthy", openai: "healthy" },
    };
    getHealthReport.mockResolvedValue(report);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(report);
    expect(warn).not.toHaveBeenCalled();
  });

  it("returns the unchanged 503 report and logs only failed check names", async () => {
    const report = {
      status: "degraded",
      version: "test",
      timestamp: "2026-01-01T00:00:00.000Z",
      checks: { api: "healthy", database: "unhealthy", openai: "unhealthy" },
      errors: { database: "private diagnostic", openai: "private endpoint" },
    };
    getHealthReport.mockResolvedValue(report);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const response = await request(app).get("/health");

    expect(response.status).toBe(503);
    expect(response.body).toEqual(report);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(warn.mock.calls[0][0]))).toEqual({
      event: "health_check_failed",
      failedChecks: ["database", "openai"],
    });
  });
});
