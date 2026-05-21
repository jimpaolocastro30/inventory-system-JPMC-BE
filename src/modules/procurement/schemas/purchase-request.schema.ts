import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { PurchaseStatus } from '../../../enums/purchase-status.enum';

export type PurchaseRequestDocument = PurchaseRequest & Document;

@Schema({ _id: false })
export class PurchaseRequestItem {
  @Prop({ type: Types.ObjectId, ref: 'InventoryItem', required: true })
  itemId!: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  quantity!: number;

  @Prop()
  notes?: string;
}

const PurchaseRequestItemSchema = SchemaFactory.createForClass(PurchaseRequestItem);

@Schema({ timestamps: true, collection: 'purchaserequests' })
export class PurchaseRequest {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  requestedBy!: Types.ObjectId;

  @Prop({ type: [PurchaseRequestItemSchema], required: true })
  items!: PurchaseRequestItem[];

  @Prop({ type: String, enum: PurchaseStatus, default: PurchaseStatus.PENDING })
  status!: PurchaseStatus;

  @Prop()
  remarks?: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;

  @Prop()
  reviewedAt?: Date;
}

export const PurchaseRequestSchema = SchemaFactory.createForClass(PurchaseRequest);
