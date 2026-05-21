import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { buildPaginatedResult, PaginationDto } from '../../common/dto/pagination.dto';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateInventoryDto, UpdateInventoryDto } from './dto/inventory.dto';
import { InventoryItem, InventoryItemDocument } from './schemas/inventory-item.schema';

@Injectable()
export class InventoryService {
  constructor(
    @InjectModel(InventoryItem.name)
    private inventoryModel: Model<InventoryItemDocument>,
    private auditService: AuditService,
    private notificationsService: NotificationsService,
  ) {}

  async create(dto: CreateInventoryDto, userId: string) {
    const existing = await this.inventoryModel.findOne({ sku: dto.sku.toUpperCase() });
    if (existing) {
      throw new ConflictException('SKU already exists');
    }

    const item = await this.inventoryModel.create({
      ...dto,
      sku: dto.sku.toUpperCase(),
    });

    await this.auditService.log({
      userId,
      action: 'inventory.create',
      resource: `InventoryItem:${String(item._id)}`,
      metadata: { sku: item.sku },
    });

    return this.findById(String(item._id));
  }

  async findAll(pagination: PaginationDto, warehouseId?: string) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;
    const filter = warehouseId ? { warehouseId } : {};

    const [data, total] = await Promise.all([
      this.inventoryModel
        .find(filter)
        .populate('categoryId', 'name')
        .populate('supplierId', 'name email')
        .populate('warehouseId', 'name location')
        .skip(skip)
        .limit(limit)
        .exec(),
      this.inventoryModel.countDocuments(filter),
    ]);

    return buildPaginatedResult(data, total, page, limit);
  }

  async findById(id: string) {
    const item = await this.inventoryModel
      .findById(id)
      .populate('categoryId', 'name')
      .populate('supplierId', 'name email')
      .populate('warehouseId', 'name location')
      .exec();

    if (!item) {
      throw new NotFoundException('Inventory item not found');
    }
    return item;
  }

  async update(id: string, dto: UpdateInventoryDto, userId: string) {
    const item = await this.inventoryModel
      .findByIdAndUpdate(id, dto, { new: true })
      .populate('categoryId', 'name')
      .populate('supplierId', 'name email')
      .populate('warehouseId', 'name location')
      .exec();

    if (!item) {
      throw new NotFoundException('Inventory item not found');
    }

    await this.auditService.log({
      userId,
      action: 'inventory.update',
      resource: `InventoryItem:${id}`,
      metadata: dto as Record<string, unknown>,
    });

    return item;
  }

  async remove(id: string, userId: string) {
    const item = await this.inventoryModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new NotFoundException('Inventory item not found');
    }

    await this.auditService.log({
      userId,
      action: 'inventory.delete',
      resource: `InventoryItem:${id}`,
    });

    return { message: 'Inventory item deleted' };
  }

  async updateQuantity(id: string, delta: number, session?: unknown) {
    const item = await this.inventoryModel
      .findByIdAndUpdate(id, { $inc: { quantity: delta } }, { new: true, session: session as never })
      .exec();

    if (!item) {
      throw new NotFoundException('Inventory item not found');
    }

    if (item.quantity <= item.reorderLevel) {
      await this.notificationsService.createLowStockAlert(item);
    }

    return item;
  }
}
