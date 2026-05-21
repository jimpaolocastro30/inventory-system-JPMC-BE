import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { UserStatus } from '../../enums/user-status.enum';
import { MovementType } from '../../enums/movement-type.enum';
import { PurchaseStatus } from '../../enums/purchase-status.enum';
import { ItemStatus } from '../../enums/item-status.enum';
import { RolesService } from '../../modules/roles/roles.service';
import { Role, RoleDocument } from '../../modules/roles/schemas/role.schema';
import { User, UserDocument } from '../../modules/users/schemas/user.schema';
import { Warehouse, WarehouseDocument } from '../../modules/warehouses/schemas/warehouse.schema';
import { Supplier, SupplierDocument } from '../../modules/suppliers/schemas/supplier.schema';
import { Category, CategoryDocument } from '../../modules/inventory/schemas/category.schema';
import {
  InventoryItem,
  InventoryItemDocument,
} from '../../modules/inventory/schemas/inventory-item.schema';
import {
  StockMovement,
  StockMovementDocument,
} from '../../modules/stock/schemas/stock-movement.schema';
import {
  PurchaseRequest,
  PurchaseRequestDocument,
} from '../../modules/procurement/schemas/purchase-request.schema';
import {
  SEED_CATEGORIES,
  SEED_INVENTORY,
  SEED_PASSWORD,
  SEED_SUPPLIERS,
  SEED_USERS,
  SEED_WAREHOUSES,
} from './seed.data';

export interface SeedResult {
  roles: number;
  users: number;
  warehouses: number;
  suppliers: number;
  categories: number;
  inventoryItems: number;
  stockMovements: number;
  purchaseRequests: number;
}

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private rolesService: RolesService,
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Warehouse.name) private warehouseModel: Model<WarehouseDocument>,
    @InjectModel(Supplier.name) private supplierModel: Model<SupplierDocument>,
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
    @InjectModel(InventoryItem.name) private inventoryModel: Model<InventoryItemDocument>,
    @InjectModel(StockMovement.name) private stockModel: Model<StockMovementDocument>,
    @InjectModel(PurchaseRequest.name) private purchaseModel: Model<PurchaseRequestDocument>,
  ) {}

  async run(clear = false): Promise<SeedResult> {
    if (clear) {
      await this.clear();
    }

    await this.rolesService.seedRoles();

    const warehouses = await this.seedWarehouses();
    const suppliers = await this.seedSuppliers();
    const categories = await this.seedCategories();
    const users = await this.seedUsers(warehouses);
    const inventoryItems = await this.seedInventory(warehouses, suppliers, categories);
    const stockMovements = await this.seedStockMovements(inventoryItems, users);
    const purchaseRequests = await this.seedPurchaseRequests(inventoryItems, users);

    const result: SeedResult = {
      roles: await this.roleModel.countDocuments(),
      users: users.length,
      warehouses: warehouses.length,
      suppliers: suppliers.length,
      categories: categories.length,
      inventoryItems: inventoryItems.length,
      stockMovements,
      purchaseRequests,
    };

    this.logger.log('Seed completed successfully');
    this.logger.log(JSON.stringify(result, null, 2));
    this.logger.log(`Default password for all seed users: ${SEED_PASSWORD}`);

    return result;
  }

  private async clear() {
    this.logger.warn('Clearing existing seed collections...');
    await Promise.all([
      this.stockModel.deleteMany({}),
      this.purchaseModel.deleteMany({}),
      this.inventoryModel.deleteMany({}),
      this.userModel.deleteMany({}),
      this.warehouseModel.deleteMany({}),
      this.supplierModel.deleteMany({}),
      this.categoryModel.deleteMany({}),
    ]);
  }

  private async seedWarehouses() {
    const docs: WarehouseDocument[] = [];
    for (const warehouse of SEED_WAREHOUSES) {
      const doc = await this.warehouseModel.findOneAndUpdate(
        { name: warehouse.name },
        { $set: warehouse },
        { upsert: true, new: true },
      );
      docs.push(doc);
    }
    return docs;
  }

  private async seedSuppliers() {
    const docs: SupplierDocument[] = [];
    for (const supplier of SEED_SUPPLIERS) {
      const doc = await this.supplierModel.findOneAndUpdate(
        { email: supplier.email },
        { $set: { ...supplier, isActive: true } },
        { upsert: true, new: true },
      );
      docs.push(doc);
    }
    return docs;
  }

  private async seedCategories() {
    const docs: CategoryDocument[] = [];
    for (const category of SEED_CATEGORIES) {
      const doc = await this.categoryModel.findOneAndUpdate(
        { name: category.name },
        { $set: category },
        { upsert: true, new: true },
      );
      docs.push(doc);
    }
    return docs;
  }

  private async seedUsers(warehouses: WarehouseDocument[]) {
    const mainWarehouse = warehouses[0];
    const hashedPassword = await bcrypt.hash(SEED_PASSWORD, 12);
    const docs: UserDocument[] = [];

    for (const [, userData] of Object.entries(SEED_USERS)) {
      const role = await this.rolesService.findByName(userData.role);
      if (!role) {
        throw new Error(`Role ${userData.role} not found`);
      }

      const doc = await this.userModel.findOneAndUpdate(
        { email: userData.email },
        {
          $set: {
            fullName: userData.fullName,
            password: hashedPassword,
            roleId: role._id,
            warehouseId:
              userData.role === 'PERSONNEL' || userData.role === 'WAREHOUSE_MANAGER'
                ? mainWarehouse._id
                : undefined,
            status: UserStatus.ACTIVE,
          },
        },
        { upsert: true, new: true },
      );
      docs.push(doc);
    }

    return docs;
  }

  private async seedInventory(
    warehouses: WarehouseDocument[],
    suppliers: SupplierDocument[],
    categories: CategoryDocument[],
  ) {
    const warehouseMap = new Map(warehouses.map((w) => [w.name, w]));
    const supplierMap = new Map(suppliers.map((s) => [s.email, s]));
    const categoryMap = new Map(categories.map((c) => [c.name, c]));
    const docs: InventoryItemDocument[] = [];

    for (const item of SEED_INVENTORY) {
      const warehouse = warehouseMap.get(item.warehouse);
      const supplier = supplierMap.get(item.supplier);
      const category = categoryMap.get(item.category);

      if (!warehouse) {
        throw new Error(`Warehouse not found: ${item.warehouse}`);
      }

      const doc = await this.inventoryModel.findOneAndUpdate(
        { sku: item.sku },
        {
          $set: {
            name: item.name,
            categoryId: category?._id,
            supplierId: supplier?._id,
            warehouseId: warehouse._id,
            quantity: item.quantity,
            reorderLevel: item.reorderLevel,
            barcode: item.barcode,
            status: ItemStatus.ACTIVE,
          },
        },
        { upsert: true, new: true },
      );
      docs.push(doc);
    }

    return docs;
  }

  private async seedStockMovements(
    items: InventoryItemDocument[],
    users: UserDocument[],
  ) {
    const admin = users.find((u) => u.email === SEED_USERS.admin.email);
    if (!admin || items.length === 0) {
      return 0;
    }

    const existing = await this.stockModel.countDocuments();
    if (existing > 0) {
      return existing;
    }

    const mouse = items.find((i) => i.sku === 'INV-10001');
    const paper = items.find((i) => i.sku === 'INV-10003');

    const movements = [
      mouse && {
        itemId: mouse._id,
        movementType: MovementType.STOCK_IN,
        quantity: 50,
        remarks: 'Initial seed stock in',
        performedBy: admin._id,
        targetWarehouseId: mouse.warehouseId,
      },
      paper && {
        itemId: paper._id,
        movementType: MovementType.STOCK_OUT,
        quantity: 2,
        remarks: 'Seed stock out sample',
        performedBy: admin._id,
        sourceWarehouseId: paper.warehouseId,
      },
    ].filter(Boolean);

    await this.stockModel.insertMany(movements);
    return movements.length;
  }

  private async seedPurchaseRequests(
    items: InventoryItemDocument[],
    users: UserDocument[],
  ) {
    const personnel = users.find((u) => u.email === SEED_USERS.personnel.email);
    const paper = items.find((i) => i.sku === 'INV-10003');

    if (!personnel || !paper) {
      return 0;
    }

    const existing = await this.purchaseModel.countDocuments();
    if (existing > 0) {
      return existing;
    }

    await this.purchaseModel.create({
      requestedBy: personnel._id,
      items: [{ itemId: paper._id, quantity: 100, notes: 'Restock low inventory' }],
      status: PurchaseStatus.PENDING,
      remarks: 'Urgent restock needed for copy paper',
    });

    return 1;
  }
}
