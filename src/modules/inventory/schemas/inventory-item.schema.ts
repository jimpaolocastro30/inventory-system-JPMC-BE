import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ItemStatus } from '../../../enums/item-status.enum';

export type InventoryItemDocument = InventoryItem & Document;

@Schema({ timestamps: true, collection: 'inventoryitems' })
export class InventoryItem {
  @Prop({ required: true, unique: true, uppercase: true })
  sku!: string;

  @Prop({ required: true })
  name!: string;

  @Prop({ type: Types.ObjectId, ref: 'Category' })
  categoryId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Supplier' })
  supplierId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Warehouse', required: true })
  warehouseId!: Types.ObjectId;

  @Prop({ required: true, default: 0, min: 0 })
  quantity!: number;

  @Prop({ default: 0, min: 0 })
  reorderLevel!: number;

  @Prop()
  barcode?: string;

  @Prop({ type: String, enum: ItemStatus, default: ItemStatus.ACTIVE })
  status!: ItemStatus;
}

export const InventoryItemSchema = SchemaFactory.createForClass(InventoryItem);
InventoryItemSchema.index({ sku: 1 });
InventoryItemSchema.index({ warehouseId: 1 });
