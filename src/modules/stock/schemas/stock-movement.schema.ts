import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { MovementType } from '../../../enums/movement-type.enum';

export type StockMovementDocument = StockMovement & Document;

@Schema({ timestamps: { createdAt: true, updatedAt: false }, collection: 'stockmovements' })
export class StockMovement {
  @Prop({ type: Types.ObjectId, ref: 'InventoryItem', required: true })
  itemId!: Types.ObjectId;

  @Prop({ type: String, enum: MovementType, required: true })
  movementType!: MovementType;

  @Prop({ required: true, min: 1 })
  quantity!: number;

  @Prop()
  remarks?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  performedBy!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Warehouse' })
  sourceWarehouseId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Warehouse' })
  targetWarehouseId?: Types.ObjectId;
}

export const StockMovementSchema = SchemaFactory.createForClass(StockMovement);
StockMovementSchema.index({ itemId: 1 });
StockMovementSchema.index({ createdAt: -1 });
