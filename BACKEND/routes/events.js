// backend/routes/events.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const sharp = require('sharp');
const Event = require('../models/Event');
const eventController = require('../controllers/eventController');

// === MULTER ===
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Только изображения!'));
  }
});

// === СЖАТИЕ ===
const compressAndSaveImage = async (req, res, next) => {
  if (!req.file) return next();

  try {
    const ext = path.extname(req.file.originalname).toLowerCase();
    const filename = `event-${Date.now()}-${Math.round(Math.random() * 1E9)}${ext}`;
    const filepath = path.join(__dirname, '..', 'public', 'uploads', filename);

    await sharp(req.file.buffer)
      .resize(1200, 800, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .png({ quality: 80 })
      .toFile(filepath);

    req.compressedImagePath = `/uploads/${filename}`;
    console.log(`Изображение сжато: ${filename}`);
    next();
  } catch (err) {
    console.error('Ошибка сжатия:', err);
    res.status(500).json({ message: 'Ошибка обработки изображения' });
  }
};

// === ОСНОВНЫЕ РОУТЫ ===
router.post('/', upload.single('image'), compressAndSaveImage, eventController.createEvent);
router.get('/', eventController.getEvents);
router.get('/:id', eventController.getEventById);

// === РЕГИСТРАЦИЯ ===
router.post('/:id/register', async (req, res) => {
  try {
    const { userId, name, username } = req.body;
    const eventId = req.params.id;

    if (!userId || !eventId) {
      return res.status(400).json({ message: 'Не указаны userId или eventId' });
    }

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Событие не найдено' });

    const userIdStr = String(userId);
    if (event.participants.some(p => String(p.userId) === userIdStr)) {
      return res.status(400).json({ message: 'Вы уже записаны' });
    }

    const participant = {
      userId: userIdStr,
      name: name?.trim() || `User ${userIdStr}`,
      username: username?.trim() || null,
      registeredAt: new Date()
    };

    event.participants.push(participant);
    await event.save();

    console.log(`Зарегистрирован: ${participant.name} (@${participant.username})`);
    res.json({ success: true, message: 'Вы успешно записались!', participant });
  } catch (err) {
    console.error('Ошибка регистрации:', err);
    res.status(500).json({ message: 'Внутренняя ошибка' });
  }
});

// === УДАЛЕНИЕ: РЕДАКТОРЫ И АДМИНЫ МОГУТ УДАЛЯТЬ ЛЮБОЕ СОБЫТИЕ ===
router.delete('/:id', async (req, res) => {
  try {
    const eventId = req.params.id;
    const userId = req.body.userId || req.query.userId;

    console.log(`Попытка удаления события ${eventId} пользователем ${userId}`);

    if (!userId || !eventId) {
      return res.status(400).json({ success: false, message: 'Не указаны ID события или пользователя.' });
    }

    // Найти событие
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Событие не найдено.' });
    }

    // Получить роль пользователя
    const User = require('../models/Resident');
    const user = await User.findOne({ telegramId: userId });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Пользователь не найден.' });
    }

    // Разрешаем удаление только редакторам и админам
    if (!['editor', 'admin'].includes(user.role)) {
      return res.status(403).json({ success: false, message: 'У вас нет прав для удаления этого события.' });
    }

    // Удаляем
    await Event.findByIdAndDelete(eventId);
    console.log(`Событие ${eventId} удалено пользователем ${userId} (${user.role})`);

    res.json({ success: true, message: 'Событие успешно удалено.' });
  } catch (err) {
    console.error('Ошибка удаления события:', err.message);
    res.status(500).json({ success: false, message: 'Ошибка сервера при удалении события.' });
  }
});

router.get('/categories', async (req, res) => {
  try {
    const categories = await Event.distinct('category');
    res.json(categories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;