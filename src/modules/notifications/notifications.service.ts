import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { buildPaginatedResult, PaginationDto } from '../../common/dto/pagination.dto';
import { PurchaseStatus } from '../../enums/purchase-status.enum';
import { InventoryItemDocument } from '../inventory/schemas/inventory-item.schema';
import { Notification, NotificationDocument } from './schemas/notification.schema';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private notificationModel: Model<NotificationDocument>,
  ) {}

  async findByRecipient(recipientId: string, pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.notificationModel
        .find({ recipientId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.notificationModel.countDocuments({ recipientId }),
    ]);

    return buildPaginatedResult(data, total, page, limit);
  }

  async markAsRead(id: string, recipientId: string) {
    return this.notificationModel
      .findOneAndUpdate({ _id: id, recipientId }, { isRead: true }, { new: true })
      .exec();
  }

  async createLowStockAlert(item: InventoryItemDocument) {
    return this.notificationModel.create({
      recipientId: item.warehouseId,
      title: 'Low Stock Alert',
      message: `Item ${item.name} (${item.sku}) is below reorder level. Current quantity: ${item.quantity}`,
      eventType: 'inventory.low_stock',
    });
  }

  async createPurchaseNotification(
    recipientId: string,
    status: PurchaseStatus,
    requestId: string,
  ) {
    return this.notificationModel.create({
      recipientId,
      title: 'Purchase Request Update',
      message: `Your purchase request ${requestId} has been ${status.toLowerCase()}.`,
      eventType: 'purchase.approved',
    });
  }
}
