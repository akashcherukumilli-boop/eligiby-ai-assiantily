import { z } from 'zod';

export const INCOME_BRACKET_MAP = {
  below_50k: 50000,
  '50k_1l': 100000,
  '1l_2l': 200000,
  '2l_3l': 300000,
  '3l_5l': 500000,
  above_5l: 1000000,
};

export const assessmentInputSchema = z.object({
  age: z.coerce.number().int().min(0).max(120),
  gender: z.enum(['male', 'female', 'other']),
  state: z.string().trim().min(2).max(80),
  habitation: z.string().trim().max(120).optional().default('Vedullanarava'),
  occupation: z.enum([
    'student',
    'farmer',
    'daily_wage',
    'street_vendor',
    'artisan',
    'self_employed',
    'homemaker',
    'salaried',
    'unemployed',
    'retired',
  ]),
  incomeBracket: z.enum(['below_50k', '50k_1l', '1l_2l', '2l_3l', '3l_5l', 'above_5l']),
  category: z.enum(['General', 'OBC', 'BC', 'SC', 'ST', 'EWS', 'Minority']),
  isStudent: z.boolean().optional().default(false),
  isFarmer: z.boolean().optional().default(false),
  isSenior: z.boolean().optional().default(false),
  isWidow: z.boolean().optional().default(false),
  hasDisability: z.boolean().optional().default(false),
  hasBplCard: z.boolean().optional().default(false),
  ownedDocuments: z.array(z.string().trim().max(120)).max(30).optional().default([]),
  language: z.enum(['en', 'te', 'hi', 'ta']).optional().default('en'),
});

export const chatInputSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  language: z.enum(['en', 'te', 'hi', 'ta']).optional().default('en'),
  usedVoice: z.boolean().optional().default(false),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(1500),
      })
    )
    .max(12)
    .optional()
    .default([]),
});

const localizedEntrySchema = z
  .object({
    title: z.string().trim().max(200).optional().default(''),
    shortDescription: z.string().trim().max(500).optional().default(''),
    benefitSummary: z.string().trim().max(500).optional().default(''),
  })
  .optional();

export const schemeCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens.'),
  title: z.string().trim().min(3).max(200),
  shortDescription: z.string().trim().min(10).max(500),
  description: z.string().trim().min(20).max(4000),
  level: z.enum(['central', 'state']),
  state: z.string().trim().min(2).max(80).default('All India'),
  category: z.enum([
    'agriculture',
    'education',
    'women',
    'senior',
    'health',
    'housing',
    'employment',
    'disability',
    'financial',
  ]),
  department: z.string().trim().max(200).optional().default(''),
  benefitAmount: z.string().trim().max(160).optional().default(''),
  benefitSummary: z.string().trim().min(5).max(600),
  officialUrl: z.string().trim().url('Must be a valid http/https URL.'),
  status: z.enum(['published', 'draft', 'archived']).optional().default('published'),
  featured: z.boolean().optional().default(false),
  localized: z
    .object({
      te: localizedEntrySchema,
      hi: localizedEntrySchema,
      ta: localizedEntrySchema,
    })
    .optional(),
  eligibilityRules: z
    .object({
      minAge: z.number().min(0).max(120).nullable().optional(),
      maxAge: z.number().min(0).max(120).nullable().optional(),
      maxIncome: z.number().min(0).nullable().optional(),
      allowedGenders: z.array(z.enum(['male', 'female', 'other', 'all'])).optional(),
      allowedCategories: z
        .array(z.enum(['General', 'OBC', 'BC', 'SC', 'ST', 'EWS', 'Minority', 'All']))
        .optional(),
      requiredOccupations: z.array(z.string().trim()).optional(),
      allowedHabitations: z.array(z.string().trim()).optional(),
      requireStudent: z.boolean().optional(),
      requireFarmer: z.boolean().optional(),
      requireSenior: z.boolean().optional(),
      requireWidow: z.boolean().optional(),
      requireDisability: z.boolean().optional(),
      requireBpl: z.boolean().optional(),
      customNotes: z.string().trim().max(600).optional(),
    })
    .optional(),
  requiredDocuments: z.array(z.string().trim().min(1)).max(30).optional().default([]),
  applicationSteps: z.array(z.string().trim().min(1)).max(20).optional().default([]),
  verificationDisclaimer: z.string().trim().max(600).optional(),
});

export const schemeUpdateSchema = schemeCreateSchema.partial();

export const schemeStatusSchema = z.object({
  status: z.enum(['published', 'draft', 'archived']),
});

export const userUpdateSchema = z.object({
  displayName: z.string().trim().min(2).max(120).optional(),
  preferredLanguage: z.enum(['en', 'te', 'hi', 'ta']).optional(),
  habitation: z.string().trim().max(120).optional(),
});

export const trackerCreateSchema = z.object({
  schemeId: z.string().trim().min(12),
  status: z
    .enum(['saved', 'preparing_docs', 'applied', 'under_review', 'approved', 'rejected'])
    .optional()
    .default('saved'),
  referenceNumber: z.string().trim().max(100).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  documentsReady: z.array(z.string().trim().max(120)).max(30).optional().default([]),
});

export const trackerUpdateSchema = z.object({
  status: z
    .enum(['saved', 'preparing_docs', 'applied', 'under_review', 'approved', 'rejected'])
    .optional(),
  referenceNumber: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(1000).optional(),
  documentsReady: z.array(z.string().trim().max(120)).max(30).optional(),
  appliedAt: z.string().datetime().nullable().optional(),
});
