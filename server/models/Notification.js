import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    dedupeKey: { type: String, required: true },
    type: { type: String, enum: ['revision-digest'], required: true },
    questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
    status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
    sentAt: Date,
    error: { type: String, maxlength: 500, default: '' }
  },
  { timestamps: true }
);

notificationSchema.index({ owner: 1, dedupeKey: 1 }, { unique: true });

export default mongoose.model('Notification', notificationSchema);
