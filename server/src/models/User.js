import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    firebaseUid: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    displayName: {
      type: String,
      default: 'Citizen',
      trim: true,
      maxlength: 120,
    },
    role: {
      type: String,
      enum: ['citizen', 'admin'],
      default: 'citizen',
      index: true,
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'te', 'hi', 'ta'],
      default: 'en',
    },
    habitation: {
      type: String,
      default: 'Vedullanarava',
      trim: true,
      maxlength: 120,
    },
    savedSchemes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Scheme',
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
