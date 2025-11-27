import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    minlength: 3,
    match: [/^[A-Za-z\s]+$/, 'Name must contain alphabets only']
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    match: [/\S+@\S+\.\S+/, 'Email is invalid']
  },
  phone: {
    type: String,
    required: true,
    unique: true,
    match: [/^\d{10,15}$/, 'Phone must be 10-15 digits']
  },
  passwordHash: { type: String, required: true },
  profile_image: { type: String }, // path or URL
  address: { type: String, maxlength: 150 },
  state: { type: String, required: true },
  city: { type: String, required: true },
  country: { type: String, required: true },
  pincode: { type: String, match: [/^\d{4,10}$/, 'Pincode 4-10 digits'] },
  role: { type: String, enum: ['user','admin'], default: 'user' },
  refreshTokens: [{ token: String, createdAt: Date }] // for refresh token rotation
},
{ timestamps: true });

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.refreshTokens;
    return ret;
  }
});

export default mongoose.model('User', userSchema);