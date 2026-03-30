const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['sell', 'exchange', 'rent', 'donate'],
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    default: null,
  },
  currency: {
    type: String,
    default: 'INR',
  },
  location: {
    type: String,
    required: true,
  },
  condition: {
    type: String,
    enum: ['new', 'like new', 'excellent', 'good', 'fair', 'poor', ''],
    default: '',
  },
  images: [{
    type: String,
  }],
  owner: {
    id: {
      type: String,
      required: true,
    },
    name: String,
    email: String,
    phone: String,
  },
  availability: {
    start: String,
    end: String,
  },
  exchangeDesired: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    enum: ['active', 'sold', 'gifted', 'inactive'],
    default: 'active',
  },
  targetCharity: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  // Rental specific
  rentalRate: {
    type: Number,
    default: null
  },
  rentalPeriod: {
    type: String,
    enum: ['day', 'week', 'month', ''],
    default: 'day'
  },
  securityDeposit: {
    type: Number,
    default: 0
  },
  maxDuration: {
    type: Number, // in days
    default: null
  },
  rentalTerms: {
    type: String,
    default: ''
  },
  charityStatus: {
    type: String,
    enum: ['none', 'pending', 'accepted', 'rejected'],
    default: 'none'
  },
  category: {
    type: String,
    default: '',
  },
  tags: {
    type: String,
    default: '',
  },
  // Payment settings (seller configures these)
  codAvailable: {
    type: Boolean,
    default: true,
  },
  paymentInfo: {
    upiId: { type: String, default: '' },
    mobileNumber: { type: String, default: '' },
    qrCodeImage: { type: String, default: '' }, // path to uploaded QR image
    acceptsOnlinePayment: { type: Boolean, default: false },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Index for search
listingSchema.index({ title: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Listing', listingSchema);
