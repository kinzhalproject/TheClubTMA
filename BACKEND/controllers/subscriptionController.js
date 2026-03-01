// backend/controllers/subscriptionController.js
const Resident = require('../models/Resident');
const axios = require('axios');

const SALEBOT_API_KEY = process.env.SALEBOT_API_KEY;
const SALEBOT_API_URL = 'https://chatter.salebot.pro/api';

class SubscriptionController {
  constructor() {
    this.checkSubscription = this.checkSubscription.bind(this);
    this.handleSalebotWebhook = this.handleSalebotWebhook.bind(this);
    this.getSubscriptionStatus = this.getSubscriptionStatus.bind(this);
    this.handleDirectStatusUpdate = this.handleDirectStatusUpdate.bind(this);
    this.handleSubscriptionActivated = this.handleSubscriptionActivated.bind(this);
    this.handleSubscriptionExpired = this.handleSubscriptionExpired.bind(this);
    this.handleCustomerCreated = this.handleCustomerCreated.bind(this);
    this.handleOrderStatusChanged = this.handleOrderStatusChanged.bind(this);
    this.handleLinkAccount = this.handleLinkAccount.bind(this);
  }

  // ===== ПРОВЕРКА ПОДПИСКИ ПРИ ВХОДЕ (ТОЛЬКО БД) =====
  async checkSubscription(req, res) {
    try {
      const { telegramId, salebotClientId } = req.body;

      console.log(`?? Вход в приложение: telegramId=${telegramId}, salebotClientId=${salebotClientId}`);

      if (!telegramId && !salebotClientId) {
        return res.status(400).json({
          success: false,
          message: 'Telegram ID или Salebot Client ID обязателен'
        });
      }

      // ТОЛЬКО ПОИСК В БД - без обращения к Salebot API
      let resident = await Resident.findOne({
        $or: [
          { telegramId: telegramId?.toString() },
          { salebotClientId: salebotClientId?.toString() }
        ]
      });

      // Если пользователя нет - создаём с inactive статусом
      if (!resident) {
        console.log(`?? Новый пользователь, создаём с inactive статусом`);
        resident = new Resident({
          telegramId: telegramId?.toString(),
          salebotClientId: salebotClientId?.toString(),
          name: 'Пользователь',
          status_for_miniapp: 'inactive'
        });
        await resident.save();
      }

      // Проверяем истечение подписки
      const now = new Date();
      let isActive = resident.status_for_miniapp === 'active';

      // Если есть дата истечения и она прошла - деактивируем
      if (isActive && resident.subscriptionExpires && resident.subscriptionExpires < now) {
        console.log(`? Подписка истекла: ${resident.subscriptionExpires}`);
        resident.status_for_miniapp = 'expired';
        await resident.save();
        isActive = false;
      }

      console.log(`? Статус из БД: ${resident.status_for_miniapp}`);

      return res.json({
        success: true,
        hasSubscription: isActive,
        user: {
          telegramId: resident.telegramId,
          salebotClientId: resident.salebotClientId,
          name: resident.name,
          status_for_miniapp: resident.status_for_miniapp,
          email: resident.email,
          phone: resident.phone,
          city: resident.city,
          sphere: resident.sphere,
          photo: resident.photo,
          subscriptionExpires: resident.subscriptionExpires,
          lastPayment: resident.lastPayment
        }
      });
    } catch (error) {
      console.error('? Ошибка в checkSubscription:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Ошибка сервера при проверке подписки'
      });
    }
  }

  // ===== ОБРАБОТЧИК WEBHOOK ОТ SALEBOT =====
  async handleSalebotWebhook(req, res) {
    try {
      const payload = req.body;
      
      console.log('\n?? === SALEBOT WEBHOOK ===');
      console.log('? Время:', new Date().toISOString());
      console.log('?? Тип:', payload.type);
      console.log('?? Данные:', JSON.stringify(payload, null, 2));
      console.log('==========================\n');

      // НОВЫЙ ФОРМАТ от Salebot (без type, но с user_id и status_for_miniapp)
      if (!payload.type && payload.user_id && payload.status_for_miniapp) {
        console.log('?? Обнаружен альтернативный формат webhook от Salebot');
        await this.handleDirectStatusUpdate(payload);
      }
      // Обработка разных типов событий (стандартный формат)
      else {
        switch (payload.type) {
          case 'payment_confirmed':
          case 'subscription_activated':
            await this.handleSubscriptionActivated(payload);
            break;
          
          case 'subscription_expired':
          case 'subscription_cancelled':
            await this.handleSubscriptionExpired(payload);
            break;
          
          case 'customer_created':
            await this.handleCustomerCreated(payload);
            break;
          
          case 'order_status_changed':
            await this.handleOrderStatusChanged(payload);
            break;
          
          case 'link_account':
            await this.handleLinkAccount(payload);
            break;
          
          case 'test':
            console.log('? Тестовый webhook');
            break;
          
          default:
            console.log('?? Неизвестный тип события:', payload.type);
        }
      }

      // Всегда возвращаем 200 для Salebot
      res.status(200).json({
        success: true,
        message: 'Webhook обработан',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('? Ошибка webhook:', error.message);
      console.error(error.stack);
      
      // Всё равно возвращаем 200, чтобы Salebot не делал повторные попытки
      res.status(200).json({
        success: false,
        error: error.message
      });
    }
  }

  // ===== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =====

  // Обработка прямого обновления статуса (новый формат Salebot)
  async handleDirectStatusUpdate(payload) {
    try {
      console.log('?? ПРЯМОЕ ОБНОВЛЕНИЕ СТАТУСА');
      console.log('   user_id:', payload.user_id);
      console.log('   tg_id:', payload.tg_id);
      console.log('   status_for_miniapp:', payload.status_for_miniapp);

      const salebotClientId = payload.user_id?.toString();
      const telegramId = payload.tg_id?.toString();
      const newStatus = payload.status_for_miniapp;

      if (!telegramId && !salebotClientId) {
        console.warn('?? Нет идентификаторов');
        return;
      }

      let resident = await Resident.findOne({
        $or: [
          telegramId ? { telegramId } : null,
          salebotClientId ? { salebotClientId } : null
        ].filter(Boolean)
      });

      if (resident) {
        const oldStatus = resident.status_for_miniapp;
        resident.status_for_miniapp = newStatus;
        resident.salebotClientId = salebotClientId || resident.salebotClientId;
        resident.telegramId = telegramId || resident.telegramId;
        resident.username = payload.username || resident.username;

        // Если статус изменился на active - обновляем даты
        if (newStatus === 'active' && oldStatus !== 'active') {
          resident.lastPayment = new Date();
          if (!resident.subscriptionExpires || resident.subscriptionExpires < new Date()) {
            resident.subscriptionExpires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
          }
        }

        // Если статус inactive/expired - обновляем дату истечения
        if ((newStatus === 'inactive' || newStatus === 'expired') && oldStatus === 'active') {
          resident.subscriptionExpires = new Date();
        }

        await resident.save();
        console.log(`? Статус обновлён: ${resident.telegramId} > ${oldStatus} > ${newStatus}`);
      } else {
        // Создаём нового пользователя
        resident = new Resident({
          telegramId,
          salebotClientId,
          username: payload.username,
          name: payload.username?.replace('@', '') || 'Пользователь',
          status_for_miniapp: newStatus,
          lastPayment: newStatus === 'active' ? new Date() : null,
          subscriptionExpires: newStatus === 'active' 
            ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
            : null
        });
        await resident.save();
        console.log(`? Создан новый пользователь: ${resident.telegramId} (${newStatus})`);
      }
    } catch (error) {
      console.error('? Ошибка прямого обновления:', error);
      throw error;
    }
  }

  async handleSubscriptionActivated(payload) {
    try {
      console.log('? АКТИВАЦИЯ ПОДПИСКИ');
      
      const salebotClientId = payload.customer?.id?.toString();
      const telegramId = payload.tg_id?.toString();
      const email = payload.customer?.email;
      
      const expiresAt = payload.subscription_expires_at
        ? new Date(payload.subscription_expires_at)
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // +30 дней по умолчанию

      if (!salebotClientId && !telegramId && !email) {
        console.warn('?? Нет идентификаторов');
        return;
      }

      let resident = await Resident.findOne({
        $or: [
          salebotClientId ? { salebotClientId } : null,
          telegramId ? { telegramId } : null,
          email ? { email } : null
        ].filter(Boolean)
      });

      if (resident) {
        // Обновляем существующего
        resident.status_for_miniapp = 'active';
        resident.salebotClientId = salebotClientId || resident.salebotClientId;
        resident.telegramId = telegramId || resident.telegramId;
        resident.email = email || resident.email;
        resident.name = payload.customer?.name || resident.name;
        resident.phone = payload.customer?.phone || resident.phone;
        resident.subscriptionExpires = expiresAt;
        resident.lastPayment = new Date();
        resident.subscriptionType = payload.subscription_type || resident.subscriptionType;
        
        await resident.save();
        console.log(`? Обновлён: ${resident.telegramId || resident.email}`);
      } else {
        // Создаём нового
        resident = new Resident({
          telegramId,
          salebotClientId,
          email,
          name: payload.customer?.name || 'Пользователь',
          phone: payload.customer?.phone,
          status_for_miniapp: 'active',
          subscriptionExpires: expiresAt,
          lastPayment: new Date(),
          subscriptionType: payload.subscription_type
        });
        
        await resident.save();
        console.log(`? Создан: ${resident.telegramId || resident.email}`);
      }
    } catch (error) {
      console.error('? Ошибка активации:', error);
      throw error;
    }
  }

  async handleSubscriptionExpired(payload) {
    try {
      console.log('? ИСТЕЧЕНИЕ/ОТМЕНА ПОДПИСКИ');
      
      const salebotClientId = payload.customer?.id?.toString();
      const telegramId = payload.tg_id?.toString();

      if (!salebotClientId && !telegramId) {
        console.warn('?? Нет идентификаторов');
        return;
      }

      const resident = await Resident.findOne({
        $or: [
          salebotClientId ? { salebotClientId } : null,
          telegramId ? { telegramId } : null
        ].filter(Boolean)
      });

      if (resident) {
        resident.status_for_miniapp = payload.type === 'subscription_expired' ? 'expired' : 'inactive';
        resident.subscriptionExpires = new Date(); // Устанавливаем текущую дату
        await resident.save();
        console.log(`? Статус изменён: ${resident.telegramId} > ${resident.status_for_miniapp}`);
      } else {
        console.warn('?? Пользователь не найден');
      }
    } catch (error) {
      console.error('? Ошибка истечения:', error);
      throw error;
    }
  }

  async handleCustomerCreated(payload) {
    try {
      console.log('?? СОЗДАН КЛИЕНТ');
      
      const salebotClientId = payload.customer?.id?.toString();
      const telegramId = payload.tg_id?.toString();
      const email = payload.customer?.email;

      if (!salebotClientId && !telegramId && !email) {
        console.warn('?? Нет идентификаторов');
        return;
      }

      let resident = await Resident.findOne({
        $or: [
          salebotClientId ? { salebotClientId } : null,
          telegramId ? { telegramId } : null,
          email ? { email } : null
        ].filter(Boolean)
      });

      if (!resident) {
        resident = new Resident({
          salebotClientId,
          telegramId,
          email,
          name: payload.customer?.name || 'Пользователь',
          phone: payload.customer?.phone,
          status_for_miniapp: 'pending' // Новый клиент без оплаты
        });
        await resident.save();
        console.log(`? Создан: ${resident.telegramId || resident.email}`);
      } else {
        // Обновляем данные если клиент уже был
        resident.salebotClientId = salebotClientId || resident.salebotClientId;
        resident.telegramId = telegramId || resident.telegramId;
        resident.email = email || resident.email;
        resident.name = payload.customer?.name || resident.name;
        resident.phone = payload.customer?.phone || resident.phone;
        await resident.save();
        console.log(`? Обновлён: ${resident.telegramId || resident.email}`);
      }
    } catch (error) {
      console.error('? Ошибка создания клиента:', error);
      throw error;
    }
  }

  async handleOrderStatusChanged(payload) {
    try {
      console.log('?? ИЗМЕНЕНИЕ СТАТУСА ЗАКАЗА');
      
      const salebotClientId = payload.customer?.id?.toString();
      const telegramId = payload.tg_id?.toString();
      const orderStatus = payload.order?.status;

      if (!salebotClientId && !telegramId) {
        console.warn('?? Нет идентификаторов');
        return;
      }

      const resident = await Resident.findOne({
        $or: [
          salebotClientId ? { salebotClientId } : null,
          telegramId ? { telegramId } : null
        ].filter(Boolean)
      });

      if (resident && orderStatus === 'paid') {
        resident.status_for_miniapp = 'active';
        resident.lastPayment = new Date();
        resident.telegramId = telegramId || resident.telegramId;
        
        // Если нет даты истечения - ставим +30 дней
        if (!resident.subscriptionExpires || resident.subscriptionExpires < new Date()) {
          resident.subscriptionExpires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        }
        
        await resident.save();
        console.log(`? Активирован после оплаты: ${resident.telegramId}`);
      }
    } catch (error) {
      console.error('? Ошибка изменения статуса:', error);
      throw error;
    }
  }

  async handleLinkAccount(payload) {
    try {
      console.log('?? СВЯЗЫВАНИЕ АККАУНТА');
      
      const salebotClientId = payload.customer?.id?.toString();
      const telegramId = payload.tg_id?.toString();
      const email = payload.customer?.email;

      if (!telegramId || (!salebotClientId && !email)) {
        console.warn('?? Недостаточно данных');
        return;
      }

      let resident = await Resident.findOne({
        $or: [
          { salebotClientId },
          { telegramId },
          { email }
        ].filter(Boolean)
      });

      if (resident) {
        resident.telegramId = telegramId;
        resident.salebotClientId = salebotClientId || resident.salebotClientId;
        resident.email = email || resident.email;
        resident.name = payload.customer?.name || resident.name;
        await resident.save();
        console.log(`? Аккаунт связан: ${telegramId}`);
      } else {
        resident = new Resident({
          telegramId,
          salebotClientId,
          email,
          name: payload.customer?.name || 'Пользователь',
          status_for_miniapp: 'pending'
        });
        await resident.save();
        console.log(`? Создан новый: ${telegramId}`);
      }
    } catch (error) {
      console.error('? Ошибка связывания:', error);
      throw error;
    }
  }

  // ===== ПОЛУЧЕНИЕ СТАТУСА (ДЛЯ АДМИНКИ) =====
  async getSubscriptionStatus(req, res) {
    try {
      const { telegramId } = req.params;

      if (!telegramId) {
        return res.status(400).json({
          success: false,
          message: 'Telegram ID обязателен'
        });
      }

      const resident = await Resident.findOne({ telegramId: telegramId.toString() });

      if (!resident) {
        return res.json({
          success: true,
          hasSubscription: false,
          user: null
        });
      }

      // Проверяем истечение
      const now = new Date();
      const isActive = resident.status_for_miniapp === 'active' && 
                      (!resident.subscriptionExpires || resident.subscriptionExpires > now);

      return res.json({
        success: true,
        hasSubscription: isActive,
        user: {
          telegramId: resident.telegramId,
          salebotClientId: resident.salebotClientId,
          name: resident.name,
          status_for_miniapp: resident.status_for_miniapp,
          email: resident.email,
          phone: resident.phone,
          subscriptionExpires: resident.subscriptionExpires,
          lastPayment: resident.lastPayment
        }
      });
    } catch (error) {
      console.error('? Ошибка получения статуса:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Ошибка сервера'
      });
    }
  }
}

module.exports = new SubscriptionController();