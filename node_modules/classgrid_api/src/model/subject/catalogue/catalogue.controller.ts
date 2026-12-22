import { type CatalogueListQuery } from "@/model/subject/catalogue/catalouge.interface.js";
import type { Response, Request } from "express";
import type { ICatalogueService } from "@/model/subject/catalogue/catalogue.service.js";
import { asyncHandler } from "@/lib/asyncHandler.js";
import { ApiError } from "@/utils/errorHandler.js";
import { ApiResponse } from "@/utils/api-response.js";
import { catalogueService } from "@/model/subject/catalogue/catalogue.container.js";

class SubjectCatalogueController {
  constructor(private readonly catalogueService: ICatalogueService) {}

  readonly getCatalogues = asyncHandler(async (req: Request, res: Response) => {
    const query: CatalogueListQuery = {
      ...(req.query.stage === "JSS" || req.query.stage === "SS"
        ? { stage: req.query.stage }
        : {}),
      ...(req.query.isActive === "true"
        ? { isActive: true }
        : req.query.isActive === "false"
          ? { isActive: false }
          : {}),
      ...(typeof req.query.suggestedTrack === "string"
        ? { suggestedTrack: req.query.suggestedTrack.trim() }
        : {}),
    };
    const catalogues = await this.catalogueService.getCatalogues(query);
    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          catalogues,
          "Subject catalogue fetched successfully",
        ),
      );
  });

  readonly getCatalogue = asyncHandler(async (req: Request, res: Response) => {
    const catalogue = await this.catalogueService.getCatalogueById(
      String(req.params.catalogueId),
    );
    if (!catalogue) throw new ApiError(404, "Subject catalogue item not found");
    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          catalogue,
          "Subject catalogue item fetched successfully",
        ),
      );
  });
}

export const subjectCatalogueController = new SubjectCatalogueController(
  catalogueService,
);
