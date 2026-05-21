import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Permission } from '../../enums/permission.enum';
import { PurchaseStatus } from '../../enums/purchase-status.enum';
import { CreatePurchaseRequestDto, ReviewPurchaseRequestDto } from './dto/procurement.dto';
import { ProcurementService } from './procurement.service';

@ApiTags('Procurement')
@ApiBearerAuth()
@Controller('api/v1/procurement')
@UseGuards(PermissionsGuard)
export class ProcurementController {
  constructor(private readonly procurementService: ProcurementService) {}

  @Post()
  @RequirePermissions(Permission.PROCUREMENT_CREATE)
  @ApiOperation({ summary: 'Create purchase request' })
  create(@Body() dto: CreatePurchaseRequestDto, @CurrentUser() user: AuthUser) {
    return this.procurementService.create(dto, user.userId);
  }

  @Get()
  @RequirePermissions(Permission.PROCUREMENT_READ)
  @ApiOperation({ summary: 'List purchase requests' })
  @ApiQuery({ name: 'status', required: false, enum: PurchaseStatus })
  findAll(
    @Query() pagination: PaginationDto,
    @Query('status') status?: PurchaseStatus,
  ) {
    return this.procurementService.findAll(pagination, status);
  }

  @Get(':id')
  @RequirePermissions(Permission.PROCUREMENT_READ)
  @ApiOperation({ summary: 'Get purchase request by ID' })
  findOne(@Param('id') id: string) {
    return this.procurementService.findById(id);
  }

  @Patch(':id/review')
  @RequirePermissions(Permission.PROCUREMENT_APPROVE)
  @ApiOperation({ summary: 'Approve or reject purchase request' })
  review(
    @Param('id') id: string,
    @Body() dto: ReviewPurchaseRequestDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.procurementService.review(id, dto, user.userId);
  }
}
