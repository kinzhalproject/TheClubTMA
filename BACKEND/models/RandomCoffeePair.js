// backend/models/RandomCoffeePair.js
const mongoose = require('mongoose');

const randomCoffeePairSchema = new mongoose.Schema({
  // ”никальный ID пары
  pairId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  // ID первого участника
  user1Id: {
    type: String,
    required: true,
    ref: 'Resident',
    index: true
  },
  // ID второго участника
  user2Id: {
    type: String,
    required: true,
    ref: 'Resident',
    index: true
  },
  // ƒата формировани€ пары
  matchedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  // ƒата истечени€ актуальности пары (например, через 2 недели)
  expiresAt: {
    type: Date,
    index: true
  },
  // ‘лаг, просмотрена ли пара первым участником
  user1Viewed: {
    type: Boolean,
    default: false,
    index: true
  },
  // ‘лаг, просмотрена ли пара вторым участником
  user2Viewed: {
    type: Boolean,
    default: false,
    index: true
  }
});

// »ндексы дл€ быстрого поиска по user1Id и user2Id
randomCoffeePairSchema.index({ user1Id: 1, expiresAt: 1 });
randomCoffeePairSchema.index({ user2Id: 1, expiresAt: 1 });

module.exports = mongoose.model('RandomCoffeePair', randomCoffeePairSchema);