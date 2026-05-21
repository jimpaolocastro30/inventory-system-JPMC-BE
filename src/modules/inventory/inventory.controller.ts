import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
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
import { CreateInventoryDto, UpdateInventoryDto } from './dto/inventory.dto';
import { InventoryService } from './inventory.service';

@ApiTags('Inventory')
@ApiBearerAuth()
@Controller('api/v1/inventory')
@UseGuards(PermissionsGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @RequirePermissions(Permission.INVENTORY_READ)
  @ApiOperation({ summary: 'List inventory items' })
  @ApiQuery({ name: 'warehouseId', required: false })
  findAll(
    @Query() pagination: PaginationDto,
    @Query('warehouseId') warehouseId?: string,
  ) {
    return this.inventoryService.findAll(pagination, warehouseId);
  }

  @Get(':id')
  @RequirePermissions(Permission.INVENTORY_READ)
  @ApiOperation({ summary: 'Get inventory item by ID' })
  findOne(@Param('id') id: string) {
    return this.inventoryService.findById(id);
  }

  @Post()
  @RequirePermissions(Permission.INVENTORY_CREATE)
  @ApiOperation({ summary: 'Create inventory item' })
  create(@Body() dto: CreateInventoryDto, @CurrentUser() user: AuthUser) {
    return this.inventoryService.create(dto, user.userId);
  }

  @Put(':id')
  @RequirePermissions(Permission.INVENTORY_UPDATE)
  @ApiOperation({ summary: 'Update inventory item' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateInventoryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.inventoryService.update(id, dto, user.userId);
  }

  @Delete(':id')
  @RequirePermissions(Permission.INVENTORY_DELETE)
  @ApiOperation({ summary: 'Delete inventory item' })
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.inventoryService.remove(id, user.userId);
  }
}
