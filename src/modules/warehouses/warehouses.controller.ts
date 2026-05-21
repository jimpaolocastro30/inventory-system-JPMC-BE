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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Permission } from '../../enums/permission.enum';
import { CreateWarehouseDto, UpdateWarehouseDto } from './dto/warehouse.dto';
import { WarehousesService } from './warehouses.service';

@ApiTags('Warehouses')
@ApiBearerAuth()
@Controller('api/v1/warehouses')
@UseGuards(PermissionsGuard)
export class WarehousesController {
  constructor(private readonly warehousesService: WarehousesService) {}

  @Post()
  @RequirePermissions(Permission.WAREHOUSE_MANAGE)
  @ApiOperation({ summary: 'Create warehouse' })
  create(@Body() dto: CreateWarehouseDto) {
    return this.warehousesService.create(dto);
  }

  @Get()
  @RequirePermissions(Permission.WAREHOUSE_READ)
  @ApiOperation({ summary: 'List warehouses' })
  findAll(@Query() pagination: PaginationDto) {
    return this.warehousesService.findAll(pagination);
  }

  @Get(':id')
  @RequirePermissions(Permission.WAREHOUSE_READ)
  @ApiOperation({ summary: 'Get warehouse by ID' })
  findOne(@Param('id') id: string) {
    return this.warehousesService.findById(id);
  }

  @Patch(':id')
  @RequirePermissions(Permission.WAREHOUSE_MANAGE)
  @ApiOperation({ summary: 'Update warehouse' })
  update(@Param('id') id: string, @Body() dto: UpdateWarehouseDto) {
    return this.warehousesService.update(id, dto);
  }
}
