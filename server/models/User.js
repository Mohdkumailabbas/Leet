import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    leetcodeUsername: { type: String, trim: true, default: '' },
    leetcodeStats: {
      totalSolved: { type: Number, min: 0 },
      easySolved: { type: Number, min: 0 },
      mediumSolved: { type: Number, min: 0 },
      hardSolved: { type: Number, min: 0 },
      acceptanceRate: { type: Number, min: 0, max: 100 },
      contestRating: { type: Number, min: 0 },
      source: { type: String, enum: ['manual', 'leetcode'], default: 'manual' },
      updatedAt: Date
    },
    preferences: {
      intervals: {
        type: [Number],
        default: [1, 3, 7, 20, 45],
        validate: {
          validator: (values) => values.length > 0 && values.every((value) => Number.isInteger(value) && value > 0)
        }
      },
      timezone: { type: String, default: 'UTC' },
      theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
      remindersEnabled: { type: Boolean, default: false },
      reminderEmail: { type: String, lowercase: true, trim: true, default: '' }
    }
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
