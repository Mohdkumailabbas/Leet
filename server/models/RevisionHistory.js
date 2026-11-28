import mongoose from 'mongoose';

const revisionHistorySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true, index: true },
    outcome: { type: String, enum: ['easy', 'hint', 'failed'], required: true },
    reviewedAt: { type: Date, required: true, default: Date.now },
    intervalBefore: { type: Number, required: true },
    intervalAfter: { type: Number, required: true },
    stageBefore: { type: Number, required: true },
    stageAfter: { type: Number, required: true },
    note: { type: String, maxlength: 2000, default: '' }
  },
  { timestamps: true }
);

revisionHistorySchema.index({ owner: 1, reviewedAt: -1 });
revisionHistorySchema.index({ owner: 1, question: 1, reviewedAt: -1 });

export default mongoose.model('RevisionHistory', revisionHistorySchema);
