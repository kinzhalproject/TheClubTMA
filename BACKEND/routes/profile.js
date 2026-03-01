// backend/routes/profile.js
const express = require('express');
const router = express.Router();
const Resident = require('../models/Resident');
const Event = require('../models/Event');

// GET /api/profile
router.get('/', async (req, res) => {
  try {
    const userId = req.query.userId;
    if (!userId) return res.status(400).json({ success: false, message: 'Не указан Telegram ID' });

    let resident = await Resident.findOne({ telegramId: userId.toString() });
    if (!resident) {
      resident = new Resident({
        telegramId: userId.toString(),
        name: 'Пользователь',
        status_for_miniapp: 'inactive',
      });
      await resident.save();
    }

    const registrations = await Event.find({ 'participants.userId': userId })
      .select('title date location registeredAt')
      .lean();

    // === ИСПРАВЛЕНО: ВСЕГДА ПОЛУЧАЕМ ПАРТНЁРА, ЕСЛИ ЕСТЬ АКТИВНЫЙ МАТЧ ===
    let partner = null;
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const hasActiveMatch = resident.lastRandomCoffeeMatch && resident.lastRandomCoffeeMatch > twoWeeksAgo;

    console.log('📊 Profile GET - userId:', userId);
    console.log('📊 lastRandomCoffeeMatch:', resident.lastRandomCoffeeMatch);
    console.log('📊 hasActiveMatch:', hasActiveMatch);
    console.log('📊 resident.lastRandomCoffeePartner:', resident.lastRandomCoffeePartner);

    if (hasActiveMatch) {
      // Если партнёр уже сохранён — используем его
      if (resident.lastRandomCoffeePartner) {
        partner = resident.lastRandomCoffeePartner;
        console.log('✅ Партнёр найден в resident.lastRandomCoffeePartner');
      } else {
        // Если партнёр не сохранён — ищем в БД
        console.log('🔍 Ищем партнёра в БД...');
        
        // ВАРИАНТ 1: Ищем того, у кого МЫ в партнёрах с такой же датой
        const pair = await Resident.findOne({
          'lastRandomCoffeePartner.telegramId': resident.telegramId,
          lastRandomCoffeeMatch: resident.lastRandomCoffeeMatch
        }).select('telegramId name username greetingForRandomCoffee');

        if (pair) {
          partner = {
            telegramId: pair.telegramId,
            name: pair.name,
            username: pair.username,
            greeting: pair.greetingForRandomCoffee || ''
          };

          console.log('✅ Партнёр найден через обратный поиск:', partner);

          // Сохраняем партнёра, чтобы не искать снова
          await Resident.updateOne(
            { telegramId: userId.toString() },
            { $set: { lastRandomCoffeePartner: partner } }
          );
          resident.lastRandomCoffeePartner = partner;
        } else {
          // ВАРИАНТ 2: Ищем всех с такой же датой матча (кроме нас)
          console.log('🔍 Вариант 1 не сработал, ищем по дате матча...');
          
          const possiblePartners = await Resident.find({
            telegramId: { $ne: resident.telegramId },
            lastRandomCoffeeMatch: resident.lastRandomCoffeeMatch,
            isSubscribedToRandomCoffee: true
          }).select('telegramId name username greetingForRandomCoffee');

          console.log('🔍 Найдено кандидатов:', possiblePartners.length);

          if (possiblePartners.length > 0) {
            const partnerDoc = possiblePartners[0];
            partner = {
              telegramId: partnerDoc.telegramId,
              name: partnerDoc.name,
              username: partnerDoc.username,
              greeting: partnerDoc.greetingForRandomCoffee || ''
            };

            console.log('✅ Партнёр найден по дате матча:', partner);

            // Сохраняем партнёра
            await Resident.updateOne(
              { telegramId: userId.toString() },
              { $set: { lastRandomCoffeePartner: partner } }
            );
            resident.lastRandomCoffeePartner = partner;
          } else {
            console.warn('⚠️ Партнёр не найден ни одним способом!');
          }
        }
      }
    }

    console.log('📤 Отправляем партнёра:', partner);

    res.json({
      success: true,
      user: {
        id: resident.telegramId,
        telegramId: resident.telegramId,
        name: resident.name,
        username: resident.username,
        email: resident.email,
        phone: resident.phone,
        city: resident.city,
        sphere: resident.sphere,
        status_for_miniapp: resident.status_for_miniapp,
        subscriptionExpires: resident.subscriptionExpires,
        subscriptionType: resident.subscriptionType,
        lastPayment: resident.lastPayment,
        isEditor: resident.isEditor,
        role: resident.role,
        // RANDOM COFFEE
        isSubscribedToRandomCoffee: resident.isSubscribedToRandomCoffee || false,
        greetingForRandomCoffee: resident.greetingForRandomCoffee || '',
        lastRandomCoffeeMatch: resident.lastRandomCoffeeMatch || null,
        lastRandomCoffeeSubscription: resident.lastRandomCoffeeSubscription || null,
        lastRandomCoffeePartner: partner || null,
      },
      registrations: registrations.map((reg) => ({
        eventId: reg._id,
        title: reg.title,
        date: reg.date,
        location: reg.location,
        registeredAt: reg.registeredAt,
      })),
    });
  } catch (err) {
    console.error('Ошибка загрузки профиля:', err.message);
    res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
});

// POST /api/profile/sync
router.post('/sync', async (req, res) => {
  try {
    const { userId, name, username } = req.body;
    if (!userId) return res.status(400).json({ success: false, message: 'Не указан Telegram ID' });

    let resident = await Resident.findOne({ telegramId: userId.toString() });
    if (resident) {
      resident.name = name || resident.name;
      resident.username = username || resident.username;
      if (!resident.city) resident.city = 'Казань';
      resident.updatedAt = new Date();
      await resident.save();
    } else {
      resident = new Resident({
        telegramId: userId.toString(),
        name: name || 'Пользователь',
        username: username || null,
        city: 'Казань',
        status_for_miniapp: 'inactive',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      await resident.save();
    }

    // Загружаем партнёра, если есть активный матч
    let partner = null;
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const hasActiveMatch = resident.lastRandomCoffeeMatch && resident.lastRandomCoffeeMatch > twoWeeksAgo;

    if (hasActiveMatch && resident.lastRandomCoffeePartner) {
      partner = resident.lastRandomCoffeePartner;
    }

    res.json({
      success: true,
      message: 'Пользователь синхронизирован',
      user: {
        id: resident.telegramId,
        telegramId: resident.telegramId,
        name: resident.name,
        username: resident.username,
        status_for_miniapp: resident.status_for_miniapp,
        email: resident.email,
        phone: resident.phone,
        city: resident.city,
        sphere: resident.sphere,
        isEditor: resident.isEditor,
        role: resident.role,
        // RANDOM COFFEE
        isSubscribedToRandomCoffee: resident.isSubscribedToRandomCoffee || false,
        greetingForRandomCoffee: resident.greetingForRandomCoffee || '',
        lastRandomCoffeeMatch: resident.lastRandomCoffeeMatch || null,
        lastRandomCoffeeSubscription: resident.lastRandomCoffeeSubscription || null,
        lastRandomCoffeePartner: partner || null,
      },
    });
  } catch (err) {
    console.error('Ошибка синхронизации:', err.message);
    res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
});

// PUT /api/profile
router.put('/', async (req, res) => {
  try {
    const { userId, city, sphere, email, phone, name } = req.body;
    if (!userId) return res.status(400).json({ success: false, message: 'Не указан userId' });

    let resident = await Resident.findOne({ telegramId: userId.toString() });
    if (!resident) return res.status(404).json({ success: false, message: 'Пользователь не найден' });

    if (city !== undefined) resident.city = city;
    if (sphere !== undefined) resident.sphere = sphere;
    if (email !== undefined) resident.email = email;
    if (phone !== undefined) resident.phone = phone;
    if (name !== undefined) resident.name = name;

    resident.updatedAt = new Date();
    await resident.save();

    // Загружаем партнёра, если есть активный матч
    let partner = null;
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const hasActiveMatch = resident.lastRandomCoffeeMatch && resident.lastRandomCoffeeMatch > twoWeeksAgo;

    if (hasActiveMatch && resident.lastRandomCoffeePartner) {
      partner = resident.lastRandomCoffeePartner;
    }

    res.json({
      success: true,
      message: 'Профиль обновлен',
      user: {
        id: resident.telegramId,
        telegramId: resident.telegramId,
        name: resident.name,
        username: resident.username,
        email: resident.email,
        phone: resident.phone,
        city: resident.city,
        sphere: resident.sphere,
        status_for_miniapp: resident.status_for_miniapp,
        subscriptionExpires: resident.subscriptionExpires,
        isEditor: resident.isEditor,
        role: resident.role,
        // RANDOM COFFEE
        isSubscribedToRandomCoffee: resident.isSubscribedToRandomCoffee || false,
        greetingForRandomCoffee: resident.greetingForRandomCoffee || '',
        lastRandomCoffeeMatch: resident.lastRandomCoffeeMatch || null,
        lastRandomCoffeeSubscription: resident.lastRandomCoffeeSubscription || null,
        lastRandomCoffeePartner: partner || null,
      },
    });
  } catch (err) {
    console.error('Ошибка обновления профиля:', err.message);
    res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
});

module.exports = router;