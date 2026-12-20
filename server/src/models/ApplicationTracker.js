import mongoose from 'mongoose';

const applicationTrackerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    schemeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Scheme',
      required: true,
    },
    status: {
      type: String,
      enum: ['saved', 'preparing_docs', 'applied', 'under_review', 'approved', 'rejected'],
      default: 'saved',
      index: true,
    },
    referenceNumber: {
      type: String,
      default: '',
      trim: true,
      maxlength: 100,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    documentsReady: {
      type: [String],
      default: [],
    },
    appliedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

applicationTrackerSchema.index({ userId: 1, schemeId: 1 }, { unique: true });

export default mongoose.model('ApplicationTracker', applicationTrackerSchema);
