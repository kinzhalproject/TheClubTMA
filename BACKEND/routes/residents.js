// backend/routes/residents.js
const express = require('express');
const router = express.Router();
const Resident = require('../models/Resident');

// GET /api/residents - получить активных резидентов с фильтрацией
router.get('/', async (req, res) => {
  try {
    const { search, city, sphere, page = 1, limit = 50 } = req.query;
    
    console.log(`📡 GET /api/residents: search=${search}, city=${city}, sphere=${sphere}`);

    let query = {
      status_for_miniapp: 'active' // Только активные
    };

    // Поиск по имени или городу
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } }
      ];
    }

    // Фильтр по городу
    if (city && city !== '') {
      query.city = city;
    }

    // Фильтр по сфере
    if (sphere && sphere !== '') {
      query.sphere = sphere;
    }

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 50;
    const skip = (pageNum - 1) * limitNum;

    console.log(`🔍 Query:`, query);

    const residents = await Resident.find(query)
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 })
      .lean();

    const total = await Resident.countDocuments(query);

    console.log(`✅ Найдено резидентов: ${residents.length} / ${total}`);

    res.json({
      success: true,
      residents,
      data: residents, // Для совместимости со старым кодом
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (err) {
    console.error('❌ Ошибка получения резидентов:', err.message);
    res.status(500).json({ 
      success: false,
      residents: [],
      message: 'Ошибка сервера' 
    });
  }
});

// GET /api/residents/cities - получить все города
router.get('/cities/list', async (req, res) => {
  try {
    const cities = await Resident.distinct('city', { status_for_miniapp: 'active' });
    
    console.log(`✅ Найдено городов: ${cities.length}`);

    res.json({
      success: true,
      cities: cities.filter(Boolean)
    });
  } catch (err) {
    console.error('❌ Ошибка получения городов:', err.message);
    res.status(500).json({
      success: false,
      cities: [],
      message: 'Ошибка сервера'
    });
  }
});

// GET /api/residents/spheres - получить все сферы
router.get('/spheres/list', async (req, res) => {
  try {
    const spheres = await Resident.distinct('sphere', { status_for_miniapp: 'active' });
    
    console.log(`✅ Найдено сфер: ${spheres.length}`);

    res.json({
      success: true,
      spheres: spheres.filter(Boolean)
    });
  } catch (err) {
    console.error('❌ Ошибка получения сфер:', err.message);
    res.status(500).json({
      success: false,
      spheres: [],
      message: 'Ошибка сервера'
    });
  }
});

// GET /api/residents/:telegramId - получить конкретного резидента
router.get('/:telegramId', async (req, res) => {
  try {
    const { telegramId } = req.params;
    
    console.log(`📡 GET /api/residents/${telegramId}`);

    const resident = await Resident.findOne({ 
      telegramId: telegramId.toString(),
      status_for_miniapp: 'active'
    });
    
    if (!resident) {
      return res.status(404).json({
        success: false,
        message: 'Резидент не найден'
      });
    }

    console.log(`✅ Резидент найден: ${resident.name}`);

    res.json({
      success: true,
      resident
    });
  } catch (err) {
    console.error('❌ Ошибка получения резидента:', err.message);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера'
    });
  }
});

module.exports = router;