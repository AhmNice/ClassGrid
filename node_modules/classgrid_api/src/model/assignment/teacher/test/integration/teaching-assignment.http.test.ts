import type { AddressInfo } from "node:net";
import express, {
  type ErrorRequestHandler,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import type { ITeachingAssignmentRepo } from "../../teachingAssignment.repo.js";
import { teachingAssignmentService } from "../../teachingAssignment.container.js";
import { teachingAssignmentRouter } from "../../teachingAssignment.route.js";

jest.mock("@/middleware/protection.js", () => ({
  protect: (req: Request, _res: Response, next: NextFunction) => {
    (
      req as Request & {
        user: {
          userId: string;
          schoolId: string;
          role: string;
          sessionId: string;
        };
      }
    ).user = {
      userId: "user-1",
      schoolId: "school-1",
      role: "ADMIN",
      sessionId: "session-1",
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

describe("teaching assignment direct API validation", () => {
  const app = express();
  let server: ReturnType<typeof app.listen>;
  let baseUrl: string;
  let repo: ITeachingAssignmentRepo;

  beforeAll(async () => {
    app.use(express.json());
    app.use("/teaching-assignments", teachingAssignmentRouter);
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
    baseUrl = `http://127.0.0.1:${address.port}/teaching-assignments`;
    repo = (
      teachingAssignmentService as unknown as {
        teachingAssignmentRepo: ITeachingAssignmentRepo;
      }
    ).teachingAssignmentRepo;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it("rejects an incompatible direct single-assignment request", async () => {
    const isValidCreateTarget = jest
      .spyOn(repo, "isValidCreateTarget")
      .mockResolvedValue(false);
    const create = jest.spyOn(repo, "create");

    const response = await fetch(baseUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sessionId: "00000000-0000-4000-8000-000000000001",
        teacherId: "00000000-0000-4000-8000-000000000002",
        subjectId: "00000000-0000-4000-8000-000000000003",
        classArmId: "00000000-0000-4000-8000-000000000004",
        periodsPerWeek: 4,
      }),
    });

    expect(response.status).toBe(422);
    expect(isValidCreateTarget).toHaveBeenCalledWith(
      expect.objectContaining({
        subjectId: "00000000-0000-4000-8000-000000000003",
        classArmId: "00000000-0000-4000-8000-000000000004",
      }),
      "school-1",
    );
    expect(create).not.toHaveBeenCalled();
  });

  it("does not persist an incompatible row submitted through the bulk API", async () => {
    const subjectId = "00000000-0000-4000-8000-000000000003";
    const teacherId = "00000000-0000-4000-8000-000000000002";
    jest.spyOn(repo, "getBulkCreateContext").mockResolvedValue({
      sessionValid: true,
      classArmValid: true,
      armSubjectIds: new Set([subjectId]),
      compatibleSubjectIds: new Set(),
      activeSubjectIds: new Set([subjectId]),
      activeTeacherIds: new Set([teacherId]),
      eligiblePairs: new Set([`${teacherId}:${subjectId}`]),
      existing: new Map(),
    });
    const create = jest.spyOn(repo, "create");
    const transaction = jest.spyOn(repo, "transaction");

    const response = await fetch(`${baseUrl}/bulk`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sessionId: "00000000-0000-4000-8000-000000000001",
        classArmId: "00000000-0000-4000-8000-000000000004",
        assignments: [{ subjectId, teacherId, periodsPerWeek: 4 }],
      }),
    });
    const result = (await response.json()) as {
      data: { created: unknown[]; failed: Array<{ message: string }> };
    };

    expect(response.status).toBe(200);
    expect(result.data.created).toHaveLength(0);
    expect(result.data.failed[0]?.message).toContain("not compatible");
    expect(create).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });
});
