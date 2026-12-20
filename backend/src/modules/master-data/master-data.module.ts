import { Module } from '@nestjs/common';
import { MasterDataService } from './master-data.service';
import { MasterDataController } from './master-data.controller';
import { CatalogService } from './catalog.service';
import { CatalogController } from './catalog.controller';

@Module({
  controllers: [MasterDataController, CatalogController],
  providers: [MasterDataService, CatalogService],
  exports: [MasterDataService, CatalogService],
})
export class MasterDataModule {}
