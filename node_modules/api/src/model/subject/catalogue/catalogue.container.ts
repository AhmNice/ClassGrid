import { SubjectCatalogueRepo } from "@/model/subject/catalogue/catalogue.repo.js";
import { CatalogueService } from "@/model/subject/catalogue/catalogue.service.js";

const catalogueRepo = new SubjectCatalogueRepo();

export const catalogueService = new CatalogueService(catalogueRepo);
