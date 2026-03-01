// backend/models/Event.js
const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    index: true
  },
  description: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true,
    index: true
  },
  location: {
    name: String,
    address: String
  },
  category: String,
  type: {
    type: String,
    enum: ['ONLINE', 'OFFLINE', 'HYBRID'],
    default: 'OFFLINE'
  },
  
  speakers: [{
    name: String,
    role: String,
    photoUrl: String
  }],
  maxParticipants: {
    type: Number,
    default: 0
  },
  currentParticipants: {
    type: Number,
    default: 0
  },
  tags: [String],
  image: String, // < ����������: imageUrl > image
  isFeatured: {
    type: Boolean,
    default: false
  },
  price: {
    type: Number,
    default: 0,
    min: 0
  },
  
  currency: {
    type: String,
    default: 'RUB',
  },
  participants: [{
    userId: { type: String, required: true },
    name: String,
    username: String,
    registeredAt: { type: Date, default: Date.now },
    isPaid: { type: Boolean, default: false },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    paidAt: Date
  }],
  createdBy: {
    type: String,
    required: true,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

eventSchema.index({ date: 1 });
eventSchema.index({ createdBy: 1 });
eventSchema.index({ category: 1 });

module.exports = mongoose.model('Event', eventSchema);