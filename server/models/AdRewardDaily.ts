import mongoose, { Schema, Document } from 'mongoose';

export interface IAdRewardDaily {
  uid: string;
  date: string;
  count: number;
  lastAt: number;
}

export interface IAdRewardDailyDocument extends IAdRewardDaily, Document {}

const AdRewardDailySchema = new Schema<IAdRewardDailyDocument>(
  {
    uid: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    count: { type: Number, required: true, default: 0, min: 0 },
    lastAt: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

AdRewardDailySchema.index({ uid: 1, date: 1 }, { unique: true });

export const AdRewardDailyModel =
  (mongoose.models.AdRewardDaily as mongoose.Model<IAdRewardDailyDocument>) ||
  mongoose.model<IAdRewardDailyDocument>('AdRewardDaily', AdRewardDailySchema);
