import type { AddressInfo } from "node:net";
import express, { type ErrorRequestHandler } from "express";
import academicTrackRouter from "../../academic-track.route.js";

jest.mock("@/middleware/protection.js", () => ({
  protect: (req: any, _res: any, next: () => void) => {
    req.user = {
      userId: "user-1",
      schoolId: "school-1",
      role: req.header("x-role") ?? "ADMIN",
    };
    next();
  },
}));
jest.mock("@/lib/prisma.js", () => ({ prisma: {} }));
jest.mock("@/utils/errorHandler.js", () => ({
  ApiError: class MockApiError extends Error {
    statusCode: number;

    constructor(statusCode: number, message: string) {
      super(message);
      this.statusCode = statusCode;
    }
  },
}));

describe("academic track mutation authorization", () => {
  const app = express();
  let server: ReturnType<typeof app.listen>;
  let baseUrl: string;

  beforeAll(async () => {
    app.use(express.json());
    app.use("/academic-tracks", academicTrackRouter);
    const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
      const statusCode =
        typeof error === "object" &&
        error !== null &&
        "statusCode" in error &&
        typeof error.statusCode === "number"
          ? error.statusCode
          : 500;
      res.status(statusCode).json({
        message: error instanceof Error ? error.message : "Unexpected error",
      });
    };
    app.use(handleError);
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}/academic-tracks`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it.each([
    ["POST", "", { name: "Custom track" }],
    ["PATCH", "/00000000-0000-4000-8000-000000000001", { isActive: false }],
    [
      "PUT",
      "/00000000-0000-4000-8000-000000000001/subjects",
      { subjectIds: [] },
    ],
  ])(
    "rejects %s mutation from a timetable officer",
    async (method, path, body) => {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          "content-type": "application/json",
          "x-role": "TIMETABLE_OFFICER",
        },
        body: JSON.stringify(body),
      });

      expect(response.status).toBe(403);
    },
  );
});
