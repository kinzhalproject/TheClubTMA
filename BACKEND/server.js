// backend/server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// ===== MIDDLEWARE =====
app.use(cors({
  origin: [
    'http://localhost:3000',
    'https://web.telegram.org',
    process.env.FRONTEND_URL,
    process.env.PRODAMUS_PAYMENT_FORM,
  ].filter(Boolean),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Telegram-User']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Раздача статических файлов
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));

// ===== ПОДКЛЮЧЕНИЕ К MONGODB =====
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/salebot_final', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
  .then(() => {
    console.log('✅ MongoDB подключена');
    
    // Запускаем планировщик Random Coffee после подключения к БД
    const { startRandomCoffeeCron } = require('./services/randomCoffeeCron');
    startRandomCoffeeCron();
  })
  .catch(err => console.error('❌ Ошибка MongoDB:', err));

// ===== ИМПОРТ МАРШРУТОВ =====
const eventsRouter = require('./routes/events');
const subscriptionRoutes = require('./routes/subscription');
const profileRoutes = require('./routes/profile');
const residentsRoutes = require('./routes/residents');
const debugRouter = require('./routes/debug');
const randomCoffeeRouter = require('./routes/randomCoffee');
const paymentRoutes = require('./routes/paymentRoutes'); // НОВОЕ

// ===== ПОДКЛЮЧЕНИЕ МАРШРУТОВ =====
app.use('/api/residents', residentsRoutes);
app.use('/api/events', eventsRouter);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/debug', debugRouter);
app.use('/api/random-coffee', randomCoffeeRouter);
app.use('/api/payments', paymentRoutes); // НОВОЕ

// ===== HEALTH CHECK =====
app.get('/api/health', (req, res) => {
  console.log('🏥 Health check');
  res.json({
    status: 'ok',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

// Корневой маршрут
app.get('/', (req, res) => {
  res.json({
    message: 'Backend API работает',
    endpoints: {
      health: '/api/health',
      subscription_check: 'POST /api/subscription/check',
      webhook: 'POST /api/subscription/webhook/salebot',
      events: '/api/events',
      residents: '/api/residents',
      profile: '/api/profile',
      random_coffee: '/api/random-coffee',
      payments: '/api/payments',
      prodamus_webhook: 'POST /api/payments/prodamus-webhook'
    }
  });
});

// ===== ОБРАБОТКА ОШИБОК =====
// 404
app.use((req, res) => {
  console.log(`⚠️ 404: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.originalUrl
  });
});

// 500
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err.message);
  console.error(err.stack);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

// ===== ЗАПУСК СЕРВЕРА =====
app.listen(PORT, '0.0.0.0', () => {
  console.log('\n🚀 ===== СЕРВЕР ЗАПУЩЕН =====');
  console.log(`🌐 API: http://localhost:${PORT}/api`);
  console.log(`☕ Random Coffee: каждые 2 недели в понедельник 10:00`);
  console.log(`💾 MongoDB: ${mongoose.connection.readyState === 1 ? '✅ Подключена' : '⏳ Подключение...'}`);
  console.log('=============================\n');
});
