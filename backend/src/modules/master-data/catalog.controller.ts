import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { CatalogProductPayload, CatalogService } from './catalog.service';

@Controller('api/v1/catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('summary')
  getSummary() {
    return this.catalogService.getSummary();
  }

  // Categories (6)
  @Get('categories')
  listCategories() {
    return this.catalogService.listCategories();
  }

  @Post('categories')
  createCategory(@Body() body: { code: string; name: string; description?: string }) {
    return this.catalogService.upsertCategory(body);
  }

  @Put('categories/:id')
  updateCategory(
    @Param('id') id: string,
    @Body() body: { code: string; name: string; description?: string },
  ) {
    return this.catalogService.upsertCategory({ ...body, id });
  }

  @Delete('categories/:id')
  deleteCategory(@Param('id') id: string) {
    return this.catalogService.deleteCategory(id);
  }

  // Types (94)
  @Get('types')
  listTypes() {
    return this.catalogService.listTypes();
  }

  @Post('types')
  createType(
    @Body() body: { code: string; name: string; categoryCode?: string; description?: string },
  ) {
    return this.catalogService.upsertType(body);
  }

  @Put('types/:id')
  updateType(
    @Param('id') id: string,
    @Body() body: { code: string; name: string; categoryCode?: string; description?: string },
  ) {
    return this.catalogService.upsertType({ ...body, id });
  }

  @Delete('types/:id')
  deleteType(@Param('id') id: string) {
    return this.catalogService.deleteType(id);
  }

  // Brands (auto-extracted)
  @Get('brands')
  listBrands() {
    return this.catalogService.listBrands();
  }

  @Post('brands')
  createBrand(
    @Body() body: { code: string; name: string; origin?: string; description?: string },
  ) {
    return this.catalogService.upsertBrand(body);
  }

  @Put('brands/:id')
  updateBrand(
    @Param('id') id: string,
    @Body() body: { code: string; name: string; origin?: string; description?: string },
  ) {
    return this.catalogService.upsertBrand({ ...body, id });
  }

  @Delete('brands/:id')
  deleteBrand(@Param('id') id: string) {
    return this.catalogService.deleteBrand(id);
  }

  // Groups (21)
  @Get('groups')
  listGroups() {
    return this.catalogService.listGroups();
  }

  @Post('groups')
  createGroup(
    @Body()
    body: {
      code: string;
      name: string;
      categoryCode?: string;
      defaultUom?: string;
      defaultDensity?: number;
      description?: string;
    },
  ) {
    return this.catalogService.upsertGroup(body);
  }

  @Put('groups/:id')
  updateGroup(
    @Param('id') id: string,
    @Body()
    body: {
      code: string;
      name: string;
      categoryCode?: string;
      defaultUom?: string;
      defaultDensity?: number;
      description?: string;
    },
  ) {
    return this.catalogService.upsertGroup({ ...body, id });
  }

  @Delete('groups/:id')
  deleteGroup(@Param('id') id: string) {
    return this.catalogService.deleteGroup(id);
  }

  // Products (4,798 master items + 22,792 color variants)
  @Get('products')
  listProducts(
    @Query()
    query: {
      page?: string;
      limit?: string;
      search?: string;
      sku?: string;
      name?: string;
      categoryCode?: string;
      groupCode?: string;
      typeCode?: string;
      brandCode?: string;
      status?: string;
      minPrice?: string;
      maxPrice?: string;
      minStock?: string;
      sortBy?: string;
      sortDir?: string;
    },
  ) {
    return this.catalogService.listProducts(query);
  }

  @Get('products/:idOrSku')
  getProduct(@Param('idOrSku') idOrSku: string) {
    return this.catalogService.getProduct(idOrSku);
  }

  @Post('products')
  createProduct(@Body() body: CatalogProductPayload) {
    return this.catalogService.createProduct(body);
  }

  @Put('products/:id')
  updateProduct(@Param('id') id: string, @Body() body: CatalogProductPayload) {
    return this.catalogService.updateProduct(id, body);
  }

  @Delete('products/:id')
  deleteProduct(@Param('id') id: string) {
    return this.catalogService.deleteProduct(id);
  }

  @Post('match-drawing-items')
  matchDrawingItems(
    @Body()
    body: {
      items: Array<{
        key?: string;
        sku?: string;
        name?: string;
        color?: string;
        qty?: number;
        brand?: string;
      }>;
    },
  ) {
    return this.catalogService.matchDrawingItems(body?.items || []);
  }

  // Inbound receipts (2-way sync with PostgreSQL)
  @Get('inbound-receipts')
  listInboundReceipts() {
    return this.catalogService.listInboundReceipts();
  }

  @Post('inbound-receipts')
  createInboundReceipt(@Body() body: any) {
    return this.catalogService.createInboundReceipt(body);
  }

  @Put('inbound-receipts/:id')
  updateInboundReceipt(@Param('id') id: string, @Body() body: any) {
    return this.catalogService.updateInboundReceipt(id, body);
  }

  @Delete('inbound-receipts/:id')
  deleteInboundReceipt(@Param('id') id: string) {
    return this.catalogService.deleteInboundReceipt(id);
  }
}
