import type { NextFunction, Request, Response } from "express";
import type { AddressInfo } from "node:net";
import express, { type ErrorRequestHandler } from "express";
import { catalogueService } from "@/model/subject/catalogue/catalogue.container.js";
import subjectCatalogueRouter from "@/model/subject/catalogue/catalogue.route.js";

jest.mock("@/middleware/protection.js", () => ({
  protect: (req: Request, res: Response, next: NextFunction) => {
    if (req.header("x-authenticated") !== "true") {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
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
jest.mock("@/model/subject/catalogue/catalogue.container.js", () => ({
  catalogueService: {
    getCatalogueById: jest.fn(),
    getCatalogues: jest.fn(),
  },
}));

describe("subject catalogue HTTP routes", () => {
  const app = express();
  const service = jest.mocked(catalogueService);
  let server: ReturnType<typeof app.listen>;
  let baseUrl: string;

  beforeAll(async () => {
    app.use(express.json());
    app.use("/subjects/catalogue", subjectCatalogueRouter);
    const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
      const statusCode =
        typeof error === "object" &&
        error !== null &&
        "statusCode" in error &&
        typeof error.statusCode === "number"
          ? error.statusCode
          : 500;
      res.status(statusCode).json({ message: error.message });
    };
    app.use(handleError);
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}/subjects/catalogue`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  beforeEach(() => {
    service.getCatalogueById.mockReset();
    service.getCatalogues.mockReset();
    service.getCatalogues.mockResolvedValue({ JSS: [], SS: [] });
  });

  it("requires authentication", async () => {
    const response = await fetch(baseUrl);

    expect(response.status).toBe(401);
    expect(service.getCatalogues).not.toHaveBeenCalled();
  });

  it("accepts and forwards stage, active-state and track filters", async () => {
    const response = await fetch(
      `${baseUrl}?stage=SS&isActive=false&suggestedTrack=Science`,
      { headers: { "x-authenticated": "true" } },
    );

    expect(response.status).toBe(200);
    expect(service.getCatalogues).toHaveBeenCalledWith({
      stage: "SS",
      isActive: false,
      suggestedTrack: "Science",
    });
  });

  it.each(["?stage=Primary", "?isActive=maybe", "?suggestedTrack=%20%20"])(
    "rejects invalid list query %s",
    async (query) => {
      const response = await fetch(`${baseUrl}${query}`, {
        headers: { "x-authenticated": "true" },
      });

      expect(response.status).toBe(422);
      expect(service.getCatalogues).not.toHaveBeenCalled();
    },
  );

  it("rejects malformed IDs and returns not found for missing or inactive entries", async () => {
    const invalidIdResponse = await fetch(`${baseUrl}/not-a-uuid`, {
      headers: { "x-authenticated": "true" },
    });
    expect(invalidIdResponse.status).toBe(422);

    service.getCatalogueById.mockResolvedValue(null);
    const missingResponse = await fetch(
      `${baseUrl}/00000000-0000-4000-8000-000000000001`,
      { headers: { "x-authenticated": "true" } },
    );
    expect(missingResponse.status).toBe(404);
  });

  it("does not expose global catalogue writes to school sessions", async () => {
    const response = await fetch(baseUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-authenticated": "true",
      },
      body: JSON.stringify({ name: "Custom", stage: "SS" }),
    });

    expect(response.status).toBe(404);
  });
});
