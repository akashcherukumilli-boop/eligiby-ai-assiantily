import mongoose from 'mongoose';

const chatLogSchema = new mongoose.Schema(
  {
    language: {
      type: String,
      enum: ['en', 'te', 'hi', 'ta'],
      default: 'en',
      index: true,
    },
    aiProvider: {
      type: String,
      enum: ['gemini', 'rule_engine'],
      default: 'rule_engine',
    },
    usedVoiceHint: {
      type: Boolean,
      default: false,
    },
    messageLength: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export default mongoose.model('ChatLog', chatLogSchema);
