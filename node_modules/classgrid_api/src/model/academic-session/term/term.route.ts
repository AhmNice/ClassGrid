import express from "express";
import { validate } from "@/middleware/validation.js";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { termController } from "./term.controller.js";
import {
  createTermReqSchema,
  termListReqSchema,
  termIdReqSchema,
  updateTermReqSchema,
} from "./term.schema.js";

const termRouter = express.Router({ mergeParams: true });
termRouter.use(protect);
termRouter.get("/", requirePermission("terms", "view"), validate(termListReqSchema), termController.getTerms);
termRouter.post(
  "/",
  requirePermission("terms", "create"),
  validate(createTermReqSchema),
  termController.createTerm,
);
termRouter.get("/:termId", requirePermission("terms", "view"), validate(termIdReqSchema), termController.getTerm);
termRouter.post(
  "/:termId/activate",
  requirePermission("terms", "update"),
  validate(termIdReqSchema),
  termController.activateTerm,
);
termRouter.patch(
  "/:termId",
  requirePermission("terms", "update"),
  validate(updateTermReqSchema),
  termController.updateTerm,
);
termRouter.delete(
  "/:termId",
  requirePermission("terms", "delete"),
  validate(termIdReqSchema),
  termController.deleteTerm,
);

export default termRouter;
