import mongoose, { Schema, Document } from 'mongoose';

export interface IStreamReport {
  reportId: string;
  episodeId: string;
  mediaType: string;
  title: string;
  serverName: string;
  reason: string;
  note: string;
  reportedAt: Date;
}

export interface IStreamReportDocument extends IStreamReport, Document {}

const StreamReportSchema = new Schema<IStreamReportDocument>(
  {
    reportId: { type: String, required: true, unique: true, index: true },
    episodeId: { type: String, required: true, maxlength: 180 },
    mediaType: { type: String, default: 'donghua', maxlength: 24 },
    title: { type: String, required: true, maxlength: 160 },
    serverName: { type: String, default: 'Server Utama', maxlength: 80 },
    reason: { type: String, default: 'Video bermasalah', maxlength: 160 },
    note: { type: String, default: '', maxlength: 240 },
    reportedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

StreamReportSchema.index({ reportedAt: -1 });

export const StreamReportModel =
  (mongoose.models.StreamReport as mongoose.Model<IStreamReportDocument>) ||
  mongoose.model<IStreamReportDocument>('StreamReport', StreamReportSchema);
