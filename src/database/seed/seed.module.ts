import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RolesModule } from '../../modules/roles/roles.module';
import { Role, RoleSchema } from '../../modules/roles/schemas/role.schema';
import { User, UserSchema } from '../../modules/users/schemas/user.schema';
import { Warehouse, WarehouseSchema } from '../../modules/warehouses/schemas/warehouse.schema';
import { Supplier, SupplierSchema } from '../../modules/suppliers/schemas/supplier.schema';
import { Category, CategorySchema } from '../../modules/inventory/schemas/category.schema';
import {
  InventoryItem,
  InventoryItemSchema,
} from '../../modules/inventory/schemas/inventory-item.schema';
import {
  StockMovement,
  StockMovementSchema,
} from '../../modules/stock/schemas/stock-movement.schema';
import {
  PurchaseRequest,
  PurchaseRequestSchema,
} from '../../modules/procurement/schemas/purchase-request.schema';
import { SeedService } from './seed.service';

@Module({
  imports: [
    RolesModule,
    MongooseModule.forFeature([
      { name: Role.name, schema: RoleSchema },
      { name: User.name, schema: UserSchema },
      { name: Warehouse.name, schema: WarehouseSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: Category.name, schema: CategorySchema },
      { name: InventoryItem.name, schema: InventoryItemSchema },
      { name: StockMovement.name, schema: StockMovementSchema },
      { name: PurchaseRequest.name, schema: PurchaseRequestSchema },
    ]),
  ],
  providers: [SeedService],
  exports: [SeedService],
})
export class SeedModule {}
