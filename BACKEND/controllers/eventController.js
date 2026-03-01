// backend/controllers/eventController.js
const Event = require('../models/Event');
const Resident = require('../models/Resident'); // ← Только Resident

exports.createEvent = async (req, res) => {
  try {
    const { 
      title, description, date, location, category, type, 
      speakers, maxParticipants, price, isFeatured 
    } = req.body;
    const userId = req.query.userId || req.body.userId;

    console.log('Creating event:', { title, userId, price, isFeatured, hasImage: !!req.file });

    if (!title || !description || !date || !userId) {
      return res.status(400).json({
        success: false,
        message: 'Не указаны обязательные поля'
      });
    }

    const resident = await Resident.findOne({ telegramId: userId.toString() });
    if (!resident?.isEditor) {
      return res.status(403).json({
        success: false,
        message: 'У вас нет прав редактора'
      });
    }

    const imagePath = req.compressedImagePath || null;

    let parsedLocation = {};
    let parsedSpeakers = [];
    try {
      parsedLocation = location ? JSON.parse(location) : {};
      parsedSpeakers = speakers ? JSON.parse(speakers) : [];
    } catch (err) {
      console.warn('Ошибка парсинга JSON:', err.message);
    }

    const newEvent = new Event({
      title,
      description,
      date: new Date(date),
      location: parsedLocation,
      category,
      type: type || 'OFFLINE',
      speakers: parsedSpeakers,
      maxParticipants: maxParticipants ? parseInt(maxParticipants) : 0,
      image: imagePath,
      createdBy: userId,
      participants: [],
      price: price ? parseFloat(price) : 0,
      isFeatured: isFeatured === 'true' || isFeatured === true
    });

    await newEvent.save();

    await Resident.findByIdAndUpdate(resident._id, { $inc: { createdEvents: 1 } });

    console.log(`Event created: ${newEvent._id} | Price: ${newEvent.price} ₽ | Featured: ${newEvent.isFeatured}`);
    res.json({ success: true, message: 'Событие создано', event: newEvent });
  } catch (err) {
    console.error('Error creating event:', err.message);
    res.status(500).json({ success: false, message: 'Ошибка создания', error: err.message });
  }
};

// === ВСЕ СОБЫТИЯ + АВТОР (из Resident) ===
exports.getEvents = async (req, res) => {
  try {
    const userId = req.query.userId;
    console.log(`Fetching events for userId: ${userId}`);

    const events = await Event.find()
      .select('title date location description image category participants speakers type createdBy price isFeatured')
      .lean();

    // Добавляем имя и юзернейм из Resident
    const populatedEvents = await Promise.all(
      events.map(async (event) => {
        const creator = await Resident.findOne({ telegramId: event.createdBy }).lean();
        return {
          ...event,
          createdByName: creator?.name || 'Неизвестно',
          createdByUsername: creator?.username || null,
        };
      })
    );

    console.log(`Found ${populatedEvents.length} events`);
    res.json({ success: true, data: populatedEvents });
  } catch (err) {
    console.error('Error fetching events:', err.message);
    res.status(500).json({ success: false, message: 'Ошибка загрузки событий' });
  }
};

// === ОДНО СОБЫТИЕ + АВТОР ===
exports.getEventById = async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`Fetching event: ${id}`);

    const event = await Event.findById(id)
      .select('title date location description image category participants speakers type createdBy price isFeatured')
      .lean();

    if (!event) {
      return res.status(404).json({ success: false, message: 'Событие не найдено' });
    }

    const creator = await Resident.findOne({ telegramId: event.createdBy }).lean();
    const enrichedEvent = {
      ...event,
      createdByName: creator?.name || 'Неизвестно',
      createdByUsername: creator?.username || null,
    };

    console.log(`Event найден: ${enrichedEvent.title} Участников: ${enrichedEvent.participants?.length || 0}`);
    res.json(enrichedEvent);
  } catch (err) {
    console.error('Error fetching event:', err.message);
    res.status(500).json({ success: false, message: 'Ошибка загрузки события' });
  }
};