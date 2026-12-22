export class CatalogueService {
    catalogueRepo;
    constructor(catalogueRepo) {
        this.catalogueRepo = catalogueRepo;
    }
    async createCatalogue(subjectCatalogue) {
        return await this.catalogueRepo.create(subjectCatalogue);
    }
    async createManyCatalogues(subjectCatalogues) {
        return await this.catalogueRepo.createMany(subjectCatalogues);
    }
    async getCatalogueById(id) {
        return await this.catalogueRepo.getCatalogueById(id);
    }
    async getCatalogues(query) {
        const catalogues = await this.catalogueRepo.getCatalogues(query);
        return {
            JSS: catalogues.filter((c) => c.stage === "JSS"),
            SS: catalogues.filter((c) => c.stage === "SS"),
        };
    }
}
