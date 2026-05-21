import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { buildPaginatedResult, PaginationDto } from '../../common/dto/pagination.dto';
import { PurchaseStatus } from '../../enums/purchase-status.enum';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreatePurchaseRequestDto, ReviewPurchaseRequestDto } from './dto/procurement.dto';
import { PurchaseRequest, PurchaseRequestDocument } from './schemas/purchase-request.schema';

@Injectable()
export class ProcurementService {
  constructor(
    @InjectModel(PurchaseRequest.name)
    private purchaseModel: Model<PurchaseRequestDocument>,
    private auditService: AuditService,
    private notificationsService: NotificationsService,
  ) {}

  async create(dto: CreatePurchaseRequestDto, userId: string) {
    const request = await this.purchaseModel.create({
      requestedBy: userId,
      items: dto.items.map((item) => ({
        itemId: item.itemId,
        quantity: item.quantity,
        notes: item.notes,
      })),
      remarks: dto.remarks,
      status: PurchaseStatus.PENDING,
    });

    await this.auditService.log({
      userId,
      action: 'procurement.create',
      resource: `PurchaseRequest:${String(request._id)}`,
    });

    return this.findById(String(request._id));
  }

  async findAll(pagination: PaginationDto, status?: PurchaseStatus) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;
    const filter = status ? { status } : {};

    const [data, total] = await Promise.all([
      this.purchaseModel
        .find(filter)
        .populate('requestedBy', 'fullName email')
        .populate('reviewedBy', 'fullName email')
        .populate('items.itemId', 'sku name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.purchaseModel.countDocuments(filter),
    ]);

    return buildPaginatedResult(data, total, page, limit);
  }

  async findById(id: string) {
    const request = await this.purchaseModel
      .findById(id)
      .populate('requestedBy', 'fullName email')
      .populate('reviewedBy', 'fullName email')
      .populate('items.itemId', 'sku name quantity')
      .exec();

    if (!request) {
      throw new NotFoundException('Purchase request not found');
    }
    return request;
  }

  async review(id: string, dto: ReviewPurchaseRequestDto, reviewerId: string) {
    const request = await this.purchaseModel.findById(id).exec();
    if (!request) {
      throw new NotFoundException('Purchase request not found');
    }

    if (request.status !== PurchaseStatus.PENDING) {
      throw new BadRequestException('Purchase request already reviewed');
    }

    if (![PurchaseStatus.APPROVED, PurchaseStatus.REJECTED].includes(dto.status)) {
      throw new BadRequestException('Invalid review status');
    }

    request.status = dto.status;
    request.reviewedBy = reviewerId as unknown as PurchaseRequestDocument['reviewedBy'];
    request.reviewedAt = new Date();
    if (dto.remarks) {
      request.remarks = dto.remarks;
    }
    await request.save();

    await this.auditService.log({
      userId: reviewerId,
      action: 'purchase.approved',
      resource: `PurchaseRequest:${id}`,
      metadata: { status: dto.status },
    });

    await this.notificationsService.createPurchaseNotification(
      String(request.requestedBy),
      dto.status,
      id,
    );

    return this.findById(id);
  }
}
