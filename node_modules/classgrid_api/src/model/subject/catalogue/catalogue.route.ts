import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { subjectCatalogueController } from "@/model/subject/catalogue/catalogue.controller.js";
import {
  catalogueIdReqSchema,
  catalogueListReqSchema,
} from "@/model/subject/catalogue/catalogue.schema.js";

const subjectCatalogueRouter = express.Router();
subjectCatalogueRouter.use(protect);
subjectCatalogueRouter.get(
  "/",
  requirePermission("subjects", "view"),
  validate(catalogueListReqSchema),
  subjectCatalogueController.getCatalogues,
);
subjectCatalogueRouter.get(
  "/:catalogueId",
  requirePermission("subjects", "view"),
  validate(catalogueIdReqSchema),
  subjectCatalogueController.getCatalogue,
);

export default subjectCatalogueRouter;
