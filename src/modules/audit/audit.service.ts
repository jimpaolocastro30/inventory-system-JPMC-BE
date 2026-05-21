import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model } from 'mongoose';
import { buildPaginatedResult, PaginationDto } from '../../common/dto/pagination.dto';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema';

export interface AuditLogInput {
  userId?: string;
  action: string;
  resource: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

@Injectable()
export class AuditService {
  constructor(@InjectModel(AuditLog.name) private auditModel: Model<AuditLogDocument>) {}

  async log(input: AuditLogInput, session?: ClientSession) {
    const [log] = await this.auditModel.create(
      [
        {
          userId: input.userId,
          action: input.action,
          resource: input.resource,
          metadata: input.metadata,
          ipAddress: input.ipAddress,
        },
      ],
      session ? { session } : undefined,
    );
    return log;
  }

  async findAll(pagination: PaginationDto, userId?: string) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;
    const filter = userId ? { userId } : {};

    const [data, total] = await Promise.all([
      this.auditModel
        .find(filter)
        .populate('userId', 'fullName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.auditModel.countDocuments(filter),
    ]);

    return buildPaginatedResult(data, total, page, limit);
  }
}
