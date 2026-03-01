// backend/models/Payment.js
const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  amount: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'paid', 'failed', 'refunded'], 
    default: 'pending' 
  },
  paymentMethod: { type: String, default: 'prodamus' },
  providerPaymentChargeId: String,
  paidAt: Date,
  errorMessage: String,
  metadata: {
    userName: String,
    username: String,
    eventTitle: String,
  }
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);