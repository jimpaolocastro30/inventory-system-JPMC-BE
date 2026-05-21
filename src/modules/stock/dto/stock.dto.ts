import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsMongoId, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class StockMovementDto {
  @ApiProperty()
  @IsMongoId()
  itemId!: string;

  @ApiProperty({ example: 20 })
  @IsNumber()
  @Min(1)
  quantity!: number;

  @ApiPropertyOptional({ example: 'Restocked from supplier' })
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class StockHistoryQueryDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  itemId?: string;
}
