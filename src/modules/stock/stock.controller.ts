import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permission } from '../../enums/permission.enum';
import { StockMovementDto, StockHistoryQueryDto } from './dto/stock.dto';
import { StockService } from './stock.service';

@ApiTags('Stock')
@ApiBearerAuth()
@Controller('api/v1/stock')
@UseGuards(PermissionsGuard)
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Post('in')
  @RequirePermissions(Permission.STOCK_CREATE)
  @ApiOperation({ summary: 'Record stock in' })
  stockIn(@Body() dto: StockMovementDto, @CurrentUser() user: AuthUser) {
    return this.stockService.stockIn(dto, user.userId);
  }

  @Post('out')
  @RequirePermissions(Permission.STOCK_CREATE)
  @ApiOperation({ summary: 'Record stock out' })
  stockOut(@Body() dto: StockMovementDto, @CurrentUser() user: AuthUser) {
    return this.stockService.stockOut(dto, user.userId);
  }

  @Get('history')
  @RequirePermissions(Permission.STOCK_READ)
  @ApiOperation({ summary: 'Get stock movement history' })
  @ApiQuery({ name: 'itemId', required: false })
  history(@Query() query: StockHistoryQueryDto) {
    return this.stockService.getHistory(query, query.itemId);
  }
}
