const mongoose = require('mongoose');

const residentSchema = new mongoose.Schema(
  {
    // ===== ОСНОВНЫЕ ДАННЫЕ =====
    telegramId: { type: String, default: null, sparse: true },
    name: { type: String, default: 'Пользователь' },
    username: { type: String, default: null },
    email: { type: String, default: null, sparse: true },
    phone: { type: String, default: null },
    photo: { type: String, default: null },

    // ===== ПРОФИЛЬ РЕЗИДЕНТА =====
    city: { type: String, default: null, index: true },
    sphere: { type: String, default: null, index: true },

    // ===== РОЛИ И ПРАВА =====
    role: {
      type: String,
      enum: ['user', 'editor', 'admin'],
      default: 'user',
      index: true,
    },
    isEditor: { type: Boolean, default: false, index: true },
    createdEvents: { type: Number, default: 0 },

    // ===== SALEBOT ДАННЫЕ =====
    salebotClientId: { type: String, default: null, index: true },
    status_for_miniapp: {
      type: String,
      enum: ['active', 'inactive', 'pending', 'expired'],
      default: 'inactive',
      index: true,
    },
    subscriptionType: { type: String, default: null },
    lastPayment: { type: Date, default: null },
    subscriptionExpires: { type: Date, default: null },

    // ===== RANDOM COFFEE =====
    isSubscribedToRandomCoffee: { type: Boolean, default: false },
    greetingForRandomCoffee: { type: String, default: '' },
    lastRandomCoffeeMatch: { type: Date, default: null },
    lastRandomCoffeePartner: {
      telegramId: String,
      name: String,
      username: String,
      greeting: String,
    },
    // Телефон, которым пользователь поделился для текущей пары (если партнер отправил свой номер)
    lastRandomCoffeePartnerSharedPhone: { type: String, default: null },
    randomCoffeeHistory: { type: [String], default: [] },

    // ===== ЛОКАЛЬНАЯ БЛОКИРОВКА =====
    blockedLocally: { type: Boolean, default: false },

    // ===== СЛУЖЕБНЫЕ ПОЛЯ =====
    createdAt: { type: Date, default: Date.now, index: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true } // ✅ правильный синтаксис
);

// === ИНДЕКСЫ ===
residentSchema.index({ telegramId: 1, status_for_miniapp: 1 }, { unique: true });
residentSchema.index({ salebotClientId: 1, status_for_miniapp: 1 });
residentSchema.index({ email: 1, status_for_miniapp: 1 });
residentSchema.index({ city: 1, status_for_miniapp: 1 });
residentSchema.index({ sphere: 1, status_for_miniapp: 1 });
residentSchema.index({ role: 1 });
residentSchema.index({ isEditor: 1 });

// === PRE-SAVE ===
residentSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  this.isEditor = this.role === 'editor' || this.role === 'admin';
  next();
});

module.exports = mongoose.model('Resident', residentSchema);
