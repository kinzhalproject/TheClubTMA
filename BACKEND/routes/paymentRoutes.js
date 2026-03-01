// backend/routes/paymentRoutes.js
const express = require('express');
const router = express.Router();
const Payment = require('../models/Payment');
const Event = require('../models/Event');

// Конфигурация
const PRODAMUS_SYSTEM_NAME = process.env.PRODAMUS_SYSTEM_NAME || 'your_system_name';
const PRODAMUS_PAYMENT_FORM = process.env.PRODAMUS_PAYMENT_FORM || process.env.PRODAMUS_API_URL || 'https://your-system.payform.ru';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';

// Константа для срока действия pending платежа (в миллисекундах)
const PENDING_PAYMENT_TIMEOUT = 15 * 60 * 1000; // 15 минут

/**
 * Проверяет, есть ли активный платеж (оплаченный или свежий pending)
 */
const hasActivePayment = async (userId, eventId) => {
  const payment = await Payment.findOne({
    userId: String(userId),
    eventId,
    status: { $in: ['paid', 'pending'] }
  });

  if (!payment) return null;

  // Если платеж оплачен - это точно активный
  if (payment.status === 'paid') {
    return payment;
  }

  // Если платеж pending - проверяем возраст
  if (payment.status === 'pending') {
    const paymentAge = Date.now() - payment.createdAt.getTime();
    
    // Если pending платеж моложе таймаута - он активен
    if (paymentAge < PENDING_PAYMENT_TIMEOUT) {
      return payment;
    }
    
    // Если pending платеж старше таймаута - он истёк
    return null;
  }

  return null;
};

/**
 * POST /api/payments/create-prodamus
 * Создание платежа через Prodamus БЕЗ предзаполнения email, телефона и промокода
 */
router.post('/create-prodamus', async (req, res) => {
  try {
    const { 
      eventId, 
      userId, 
      username,
      name,
      amount, 
      title,
    } = req.body;

    console.log('?? Создание платежа Prodamus:', { eventId, userId, amount });

    if (!eventId || !userId || !amount) {
      return res.status(400).json({ 
        success: false, 
        message: 'Не указаны обязательные параметры' 
      });
    }

    // Проверяем существование события
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ 
        success: false, 
        message: 'Событие не найдено' 
      });
    }

    // ГЛАВНОЕ: Проверяем активный платеж (paid или свежий pending)
    const activePayment = await hasActivePayment(userId, eventId);

    if (activePayment) {
      if (activePayment.status === 'paid') {
        console.log('? Попытка оплатить уже оплаченное событие:', eventId);
        return res.status(400).json({
          success: false,
          message: 'Вы уже оплатили это мероприятие'
        });
      }
      
      if (activePayment.status === 'pending') {
        console.log('? Возвращаем существующий свежий pending платеж:', activePayment._id);
        
        // Переформируем URL с актуальными данными
        const paymentData = {
          order_id: activePayment._id.toString(),
          do: 'pay',
          sys: PRODAMUS_SYSTEM_NAME,
          'products[0][name]': title || event.title,
          'products[0][price]': amount,
          'products[0][quantity]': 1,
          'products[0][tax]': 'none',
          urlReturn: `${FRONTEND_URL}/event/${eventId}`,
          urlSuccess: `${FRONTEND_URL}/event/${eventId}?payment=success`,
          urlNotification: `${BACKEND_URL}/api/payments/prodamus-webhook`,
        };
        
        const params = new URLSearchParams(paymentData);
        const paymentUrl = `${PRODAMUS_PAYMENT_FORM}?${params.toString()}`;
        
        return res.json({
          success: true,
          paymentId: activePayment._id,
          paymentUrl: paymentUrl,
          message: 'Платеж уже создан, повторно используем его'
        });
      }
    }

    // Создаем новую запись о платеже
    const payment = new Payment({
      userId: String(userId),
      eventId,
      amount,
      status: 'pending',
      paymentMethod: 'prodamus',
      metadata: {
        userName: name,
        eventTitle: title,
        username: username,
      }
    });

    await payment.save();

    const orderId = payment._id.toString();
    
    // Формируем параметры для Prodamus
    const paymentData = {
      order_id: orderId,
      do: 'pay',
      sys: PRODAMUS_SYSTEM_NAME,
      'products[0][name]': title || event.title,
      'products[0][price]': amount,
      'products[0][quantity]': 1,
      'products[0][tax]': 'none',
      urlReturn: `${FRONTEND_URL}/event/${eventId}`,
      urlSuccess: `${FRONTEND_URL}/event/${eventId}?payment=success`,
      urlNotification: `${BACKEND_URL}/api/payments/prodamus-webhook`,
    };

    const params = new URLSearchParams(paymentData);
    const paymentUrl = `${PRODAMUS_PAYMENT_FORM}?${params.toString()}`;

    console.log('? Новый платеж создан:', payment._id);

    res.json({
      success: true,
      paymentId: payment._id,
      paymentUrl: paymentUrl,
      message: 'Платеж создан'
    });

  } catch (error) {
    console.error('? Ошибка создания платежа Prodamus:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Ошибка создания платежа',
      error: error.message 
    });
  }
});

/**
 * POST /api/payments/prodamus-webhook
 * Webhook от Prodamus для обработки уведомлений о платежах
 */
router.post('/prodamus-webhook', async (req, res) => {
  try {
    console.log('?? Получен webhook от Prodamus:', JSON.stringify(req.body, null, 2));

    const {
      order_id,
      order_num,
      customer_email,
      customer_phone,
      payment_status,
      products,
      payment_type,
      date,
      promo_code,
    } = req.body;

    console.log('?? Ищем платёж по order_num:', order_num);
    
    const payment = await Payment.findById(order_num);
    if (!payment) {
      console.error('? Платеж не найден по order_num:', order_num);
      return res.status(404).json({ 
        success: false, 
        message: 'Payment not found' 
      });
    }

    console.log('? Платёж найден:', payment._id);

    // Обновляем статус платежа
    if (payment_status === 'success') {
      payment.status = 'paid';
      payment.paidAt = new Date(date);
      payment.providerPaymentChargeId = order_id;
      
      payment.metadata.customerEmail = customer_email;
      payment.metadata.customerPhone = customer_phone;
      if (promo_code) {
        payment.metadata.promoCode = promo_code;
      }
      
      await payment.save();

      console.log('?? Платеж подтвержден:', payment._id);

      // Регистрируем пользователя на событие
      const event = await Event.findById(payment.eventId);
      if (event) {
        const alreadyRegistered = event.participants.some(
          p => String(p.userId) === String(payment.userId)
        );

        if (!alreadyRegistered) {
          event.participants.push({
            userId: payment.userId,
            name: payment.metadata.userName || 'Пользователь',
            username: payment.metadata.username,
            registeredAt: new Date(),
            isPaid: true,
            paymentId: payment._id,
            paidAt: new Date()
          });
          await event.save();
          console.log('?? Пользователь зарегистрирован на событие:', event.title);
        }
      }
    } else if (payment_status === 'fail') {
      payment.status = 'failed';
      payment.errorMessage = 'Payment failed';
      await payment.save();
      console.log('? Платеж не прошел:', payment._id);
    }

    res.json({ success: true, message: 'Webhook processed' });

  } catch (error) {
    console.error('? Ошибка обработки webhook Prodamus:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Webhook processing error',
      error: error.message 
    });
  }
});

/**
 * GET /api/payments/status/:paymentId
 * Проверка статуса платежа
 */
router.get('/status/:paymentId', async (req, res) => {
  try {
    const { paymentId } = req.params;

    const payment = await Payment.findById(paymentId)
      .populate('eventId', 'title date image');

    if (!payment) {
      return res.status(404).json({ 
        success: false, 
        message: 'Платеж не найден' 
      });
    }

    res.json({
      success: true,
      payment
    });

  } catch (error) {
    console.error('? Ошибка получения статуса платежа:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Ошибка получения статуса',
      error: error.message 
    });
  }
});

/**
 * GET /api/payments/check-event-payment
 * Проверка есть ли оплаченный платёж для события
 */
router.get('/check-event-payment', async (req, res) => {
  try {
    const { eventId, userId } = req.query;

    if (!eventId || !userId) {
      return res.status(400).json({
        success: false,
        message: 'Не указаны eventId или userId'
      });
    }

    const payment = await Payment.findOne({
      userId: String(userId),
      eventId,
      status: 'paid'
    });

    res.json({
      success: true,
      hasPaidPayment: !!payment,
      payment: payment || null
    });

  } catch (error) {
    console.error('? Ошибка проверки платежа:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка проверки',
      error: error.message
    });
  }
});

module.exports = router;