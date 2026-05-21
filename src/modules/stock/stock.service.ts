import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ClientSession, Connection, Model } from 'mongoose';
import { buildPaginatedResult, PaginationDto } from '../../common/dto/pagination.dto';
import { MovementType } from '../../enums/movement-type.enum';
import { AuditService } from '../audit/audit.service';
import { InventoryService } from '../inventory/inventory.service';
import { StockMovementDto } from './dto/stock.dto';
import { StockMovement, StockMovementDocument } from './schemas/stock-movement.schema';

@Injectable()
export class StockService {
  constructor(
    @InjectModel(StockMovement.name)
    private stockModel: Model<StockMovementDocument>,
    @InjectConnection() private connection: Connection,
    private inventoryService: InventoryService,
    private auditService: AuditService,
  ) {}

  async stockIn(dto: StockMovementDto, userId: string) {
    return this.processMovement(dto, MovementType.STOCK_IN, userId, dto.quantity);
  }

  async stockOut(dto: StockMovementDto, userId: string) {
    const item = await this.inventoryService.findById(dto.itemId);
    if (item.quantity < dto.quantity) {
      throw new BadRequestException('Insufficient stock quantity');
    }
    return this.processMovement(dto, MovementType.STOCK_OUT, userId, -dto.quantity);
  }

  async getHistory(pagination: PaginationDto, itemId?: string) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;
    const filter = itemId ? { itemId } : {};

    const [data, total] = await Promise.all([
      this.stockModel
        .find(filter)
        .populate('itemId', 'sku name')
        .populate('performedBy', 'fullName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.stockModel.countDocuments(filter),
    ]);

    return buildPaginatedResult(data, total, page, limit);
  }

  private async processMovement(
    dto: StockMovementDto,
    movementType: MovementType,
    userId: string,
    quantityDelta: number,
  ) {
    if (process.env.NODE_ENV === 'test') {
      return this.processMovementCore(dto, movementType, userId, quantityDelta);
    }

    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      const result = await this.processMovementCore(
        dto,
        movementType,
        userId,
        quantityDelta,
        session,
      );
      await session.commitTransaction();
      return result;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  private async processMovementCore(
    dto: StockMovementDto,
    movementType: MovementType,
    userId: string,
    quantityDelta: number,
    session?: ClientSession,
  ) {
    const item = await this.inventoryService.findById(dto.itemId);

    const [movement] = await this.stockModel.create(
      [
        {
          itemId: dto.itemId,
          movementType,
          quantity: dto.quantity,
          remarks: dto.remarks,
          performedBy: userId,
          sourceWarehouseId:
            movementType === MovementType.STOCK_OUT ? item.warehouseId : undefined,
          targetWarehouseId:
            movementType === MovementType.STOCK_IN ? item.warehouseId : undefined,
        },
      ],
      session ? { session } : undefined,
    );

    await this.inventoryService.updateQuantity(dto.itemId, quantityDelta, session);

    await this.auditService.log(
      {
        userId,
        action: 'stock.created',
        resource: `StockMovement:${String(movement._id)}`,
        metadata: { movementType, quantity: dto.quantity, itemId: dto.itemId },
      },
      session,
    );

    return this.stockModel
      .findById(movement._id)
      .populate('itemId', 'sku name quantity')
      .populate('performedBy', 'fullName email')
      .exec();
  }
}
