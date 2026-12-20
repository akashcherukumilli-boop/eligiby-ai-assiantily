import mongoose from 'mongoose';

const localizedTextSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    shortDescription: { type: String, trim: true, default: '' },
    benefitSummary: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const eligibilityRulesSchema = new mongoose.Schema(
  {
    minAge: { type: Number, min: 0, max: 120, default: null },
    maxAge: { type: Number, min: 0, max: 120, default: null },
    maxIncome: { type: Number, min: 0, default: null }, // annual INR
    allowedGenders: {
      type: [String],
      enum: ['male', 'female', 'other', 'all'],
      default: ['all'],
    },
    allowedCategories: {
      type: [String],
      enum: ['General', 'OBC', 'BC', 'SC', 'ST', 'EWS', 'Minority', 'All'],
      default: ['All'],
    },
    requiredOccupations: {
      type: [String],
      default: [],
    },
    allowedHabitations: {
      type: [String],
      default: [],
    },
    requireStudent: { type: Boolean, default: false },
    requireFarmer: { type: Boolean, default: false },
    requireSenior: { type: Boolean, default: false },
    requireWidow: { type: Boolean, default: false },
    requireDisability: { type: Boolean, default: false },
    requireBpl: { type: Boolean, default: false },
    customNotes: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const schemeSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    shortDescription: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    level: {
      type: String,
      enum: ['central', 'state'],
      required: true,
      index: true,
    },
    state: {
      type: String,
      default: 'All India',
      trim: true,
      index: true,
    },
    category: {
      type: String,
      enum: [
        'agriculture',
        'education',
        'women',
        'senior',
        'health',
        'housing',
        'employment',
        'disability',
        'financial',
      ],
      required: true,
      index: true,
    },
    department: {
      type: String,
      default: '',
      trim: true,
    },
    benefitAmount: {
      type: String,
      default: '',
      trim: true,
    },
    benefitSummary: {
      type: String,
      required: true,
      trim: true,
    },
    officialUrl: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['published', 'draft', 'archived'],
      default: 'published',
      index: true,
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
    localized: {
      te: { type: localizedTextSchema, default: () => ({}) },
      hi: { type: localizedTextSchema, default: () => ({}) },
      ta: { type: localizedTextSchema, default: () => ({}) },
    },
    eligibilityRules: {
      type: eligibilityRulesSchema,
      default: () => ({}),
    },
    requiredDocuments: {
      type: [String],
      default: [],
    },
    applicationSteps: {
      type: [String],
      default: [],
    },
    verificationDisclaimer: {
      type: String,
      default:
        'Illustrative CSP reference data. Please verify the latest eligibility rules, deadlines, and benefits on the official government portal or at your nearest Village/Ward Secretariat (Grama/Ward Sachivalayam).',
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

schemeSchema.index({ title: 'text', shortDescription: 'text', description: 'text', category: 'text' });

export default mongoose.model('Scheme', schemeSchema);
