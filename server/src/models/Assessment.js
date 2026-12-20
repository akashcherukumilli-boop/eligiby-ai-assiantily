import mongoose from 'mongoose';

const matchedSchemeResultSchema = new mongoose.Schema(
  {
    schemeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Scheme',
      required: true,
    },
    slug: { type: String, required: true },
    title: { type: String, required: true },
    level: { type: String, enum: ['central', 'state'], default: 'central' },
    category: { type: String, default: '' },
    benefitSummary: { type: String, default: '' },
    officialUrl: { type: String, default: '' },
    ruleScore: { type: Number, min: 0, max: 100, required: true },
    aiConfidence: { type: Number, min: 0, max: 100, required: true },
    status: {
      type: String,
      enum: ['likely_eligible', 'needs_verification', 'partial_match'],
      default: 'needs_verification',
    },
    whyYouQualify: { type: [String], default: [] },
    whatToVerify: { type: [String], default: [] },
    missingDocuments: { type: [String], default: [] },
  },
  { _id: false }
);

const assessmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    profileSnapshot: {
      age: { type: Number, required: true },
      gender: { type: String, required: true },
      state: { type: String, required: true },
      habitation: { type: String, default: '' },
      occupation: { type: String, required: true },
      incomeBracket: { type: String, required: true },
      maxIncomeValue: { type: Number, required: true },
      category: { type: String, required: true },
      isStudent: { type: Boolean, default: false },
      isFarmer: { type: Boolean, default: false },
      isSenior: { type: Boolean, default: false },
      isWidow: { type: Boolean, default: false },
      hasDisability: { type: Boolean, default: false },
      hasBplCard: { type: Boolean, default: false },
      ownedDocuments: { type: [String], default: [] },
    },
    language: {
      type: String,
      enum: ['en', 'te', 'hi', 'ta'],
      default: 'en',
      index: true,
    },
    matchedSchemes: {
      type: [matchedSchemeResultSchema],
      default: [],
    },
    aiSummary: {
      type: String,
      default: '',
    },
    aiProvider: {
      type: String,
      enum: ['gemini', 'rule_engine'],
      default: 'rule_engine',
    },
  },
  { timestamps: true }
);

assessmentSchema.index({ createdAt: -1 });

export default mongoose.model('Assessment', assessmentSchema);
