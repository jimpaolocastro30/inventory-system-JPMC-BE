import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permission } from '../../enums/permission.enum';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@ApiBearerAuth()
@Controller('api/v1/reports')
@UseGuards(PermissionsGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  @RequirePermissions(Permission.REPORT_READ)
  @ApiOperation({ summary: 'Get dashboard summary metrics' })
  getDashboard() {
    return this.reportsService.getDashboardSummary();
  }

  @Get('low-stock')
  @RequirePermissions(Permission.REPORT_READ)
  @ApiOperation({ summary: 'Get low stock items report' })
  getLowStock() {
    return this.reportsService.getLowStockReport();
  }

  @Get('stock-movements')
  @RequirePermissions(Permission.REPORT_READ)
  @ApiOperation({ summary: 'Get stock movement summary' })
  @ApiQuery({ name: 'days', required: false, type: Number })
  getStockMovements(@Query('days') days?: string) {
    return this.reportsService.getStockMovementSummary(days ? parseInt(days, 10) : 30);
  }
}
