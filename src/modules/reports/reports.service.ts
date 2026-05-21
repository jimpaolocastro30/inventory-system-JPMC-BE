import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ItemStatus } from '../../enums/item-status.enum';
import { PurchaseStatus } from '../../enums/purchase-status.enum';
import { InventoryItem, InventoryItemDocument } from '../inventory/schemas/inventory-item.schema';
import { StockMovement, StockMovementDocument } from '../stock/schemas/stock-movement.schema';
import { PurchaseRequest, PurchaseRequestDocument } from '../procurement/schemas/purchase-request.schema';

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(InventoryItem.name)
    private inventoryModel: Model<InventoryItemDocument>,
    @InjectModel(StockMovement.name)
    private stockModel: Model<StockMovementDocument>,
    @InjectModel(PurchaseRequest.name)
    private purchaseModel: Model<PurchaseRequestDocument>,
  ) {}

  async getDashboardSummary() {
    const [
      totalItems,
      lowStockItems,
      totalStockMovements,
      pendingPurchases,
      approvedPurchases,
    ] = await Promise.all([
      this.inventoryModel.countDocuments({ status: ItemStatus.ACTIVE }),
      this.inventoryModel.countDocuments({
        $expr: { $lte: ['$quantity', '$reorderLevel'] },
        status: ItemStatus.ACTIVE,
      }),
      this.stockModel.countDocuments(),
      this.purchaseModel.countDocuments({ status: PurchaseStatus.PENDING }),
      this.purchaseModel.countDocuments({ status: PurchaseStatus.APPROVED }),
    ]);

    return {
      totalItems,
      lowStockItems,
      totalStockMovements,
      pendingPurchases,
      approvedPurchases,
    };
  }

  async getLowStockReport() {
    return this.inventoryModel
      .find({
        $expr: { $lte: ['$quantity', '$reorderLevel'] },
        status: ItemStatus.ACTIVE,
      })
      .populate('warehouseId', 'name location')
      .populate('supplierId', 'name email')
      .exec();
  }

  async getStockMovementSummary(days = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    return this.stockModel.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: '$movementType',
          totalQuantity: { $sum: '$quantity' },
          count: { $sum: 1 },
        },
      },
    ]);
  }
}
