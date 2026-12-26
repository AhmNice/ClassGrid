import { SubjectCatalogueRepo } from "./catalogue.repo.js";
import { CatalogueService } from "./catalogue.service.js";
const catalogueRepo = new SubjectCatalogueRepo();
export const catalogueService = new CatalogueService(catalogueRepo);
