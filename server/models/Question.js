import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dedupeKey: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    problemId: { type: String, trim: true, default: '' },
    url: { type: String, trim: true, default: '' },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
    topics: { type: [String], default: [] },
    firstSolvedAt: { type: Date, required: true, default: Date.now },
    lastRevisionAt: { type: Date, default: null },
    nextReviewAt: { type: Date, required: true, index: true },
    scheduleStage: { type: Number, min: 0, default: 0 },
    intervalDays: { type: Number, min: 1, default: 1 },
    attempts: { type: Number, min: 1, default: 1 },
    timeComplexity: { type: String, trim: true, maxlength: 80, default: '' },
    spaceComplexity: { type: String, trim: true, maxlength: 80, default: '' },
    notes: { type: String, maxlength: 10000, default: '' },
    solutionReference: { type: String, maxlength: 10000, default: '' },
    status: { type: String, enum: ['active', 'mastered'], default: 'active' }
  },
  { timestamps: true }
);

questionSchema.index({ owner: 1, dedupeKey: 1 }, { unique: true });
questionSchema.index({ owner: 1, nextReviewAt: 1 });
questionSchema.index({ owner: 1, firstSolvedAt: -1 });
questionSchema.index({ owner: 1, difficulty: 1, topics: 1 });

export default mongoose.model('Question', questionSchema);
