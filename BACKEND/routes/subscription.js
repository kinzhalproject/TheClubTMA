// backend/routes/subscription.js
const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscriptionController');

// ===== ОСНОВНЫЕ МАРШРУТЫ =====

// Проверка подписки при входе в приложение (только БД)
router.post('/check', subscriptionController.checkSubscription);

// Webhook от Salebot (обновляет БД)
router.post('/webhook/salebot', subscriptionController.handleSalebotWebhook);

// Получение статуса подписки по ID
router.get('/status/:telegramId', subscriptionController.getSubscriptionStatus);

// ===== ДОПОЛНИТЕЛЬНЫЕ МАРШРУТЫ =====

// Ручное обновление/сброс кэша (опционально)
router.post('/refresh', async (req, res) => {
  try {
    console.log('?? Ручное обновление данных');
    
    // Здесь можно добавить логику для очистки кэша
    // или принудительной синхронизации с Salebot
    
    res.json({ 
      success: true, 
      message: 'Данные обновлены',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('? Ошибка обновления:', error.message);
    res.status(500).json({ 
      success: false, 
      message: 'Ошибка сервера' 
    });
  }
});

// Тестовый endpoint для проверки webhook
router.get('/webhook/test', (req, res) => {
  console.log('?? Тест webhook endpoint');
  res.json({
    success: true,
    message: 'Webhook endpoint доступен',
    url: 'POST /api/subscription/webhook/salebot',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;