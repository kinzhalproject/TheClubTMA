// backend/routes/randomCoffee.js
const express = require('express');
const router = express.Router();
const Resident = require('../models/Resident');

// POST /api/random-coffee/save-greeting - ��������� �����������
router.post('/save-greeting', async (req, res) => {
  try {
    const { userId, greeting } = req.body;
    if (!userId) return res.status(400).json({ success: false, message: 'userId ����������' });

    let resident = await Resident.findOne({ telegramId: userId.toString() });
    if (!resident) {
      resident = new Resident({ 
        telegramId: userId.toString(), 
        name: '������������',
        status_for_miniapp: 'active'
      });
    }

    const now = new Date();
    
    const hasActivePair = resident.lastRandomCoffeeMatch &&
      new Date(resident.lastRandomCoffeeMatch).getTime() > now.getTime() - 14 * 24 * 60 * 60 * 1000;

    if (hasActivePair) {
      return res.status(400).json({ 
        success: false, 
        message: '������ ������ ����������� �� ����� �������� ����. ��������� � ��������� ������.',
        lockedUntil: new Date(new Date(resident.lastRandomCoffeeMatch).getTime() + 14 * 24 * 60 * 60 * 1000)
      });
    }

    resident.greetingForRandomCoffee = greeting?.substring(0, 500) || '';
    resident.updatedAt = new Date();
    await resident.save();

    res.json({
      success: true,
      message: '����������� ���������',
      greeting: resident.greetingForRandomCoffee,
      willBeUsedInNextRound: true
    });
  } catch (err) {
    console.error('? ������ ���������� �����������:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// POST /api/random-coffee/create-pairs - ������� ����
router.post('/create-pairs', async (req, res) => {
  try {
    console.log('? �������� �������� ��� Random Coffee...');
    const result = await createAllPairs();
    res.json({
      success: true,
      message: '���� �������',
      ...result
    });
  } catch (err) {
    console.error('? ������ �������� ���:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// GET /api/random-coffee/stats - ����������
router.get('/stats', async (req, res) => {
  try {
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    
    const totalActive = await Resident.countDocuments({ status_for_miniapp: 'active' });
    const withGreeting = await Resident.countDocuments({ 
      status_for_miniapp: 'active',
      greetingForRandomCoffee: { $ne: '', $exists: true }
    });
    const inActivePairs = await Resident.countDocuments({
      lastRandomCoffeeMatch: { $gt: twoWeeksAgo }
    });

    res.json({
      success: true,
      stats: {
        totalActive,
        withGreeting,
        inActivePairs,
        readyForNextRound: totalActive - inActivePairs
      }
    });
  } catch (err) {
    console.error('? ������ ��������� ����������:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// GET /api/random-coffee/my-status - ��� ������
router.get('/my-status/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const resident = await Resident.findOne({ telegramId: userId.toString() });
    
    if (!resident) {
      return res.json({ success: true, status: 'no_user' });
    }

    const now = new Date();
    const hasActivePair = resident.lastRandomCoffeeMatch &&
      new Date(resident.lastRandomCoffeeMatch).getTime() > now.getTime() - 14 * 24 * 60 * 60 * 1000;

    const pairExpiresAt = resident.lastRandomCoffeeMatch 
      ? new Date(resident.lastRandomCoffeeMatch).getTime() + 14 * 24 * 60 * 60 * 1000
      : null;

    res.json({
      success: true,
      hasActivePair,
      hasGreeting: !!(resident.greetingForRandomCoffee && resident.greetingForRandomCoffee.trim().length > 0),
      greeting: resident.greetingForRandomCoffee || '',
      greetingIsLocked: hasActivePair,
      partner: hasActivePair ? resident.lastRandomCoffeePartner : null,
      partnerSharedPhone: resident.lastRandomCoffeePartnerSharedPhone || null,
      pairExpiresAt,
      daysUntilNewPair: pairExpiresAt ? Math.ceil((pairExpiresAt - now.getTime()) / (24 * 60 * 60 * 1000)) : null
    });
  } catch (err) {
    console.error('? ������ ��������� �������:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// POST /api/random-coffee/share-phone - сохранить/поделиться телефоном с партнером
router.post('/share-phone', async (req, res) => {
  try {
    const { userId, phone } = req.body;
    if (!userId || !phone) return res.status(400).json({ success: false, message: 'userId и phone обязательны' });

    const resident = await Resident.findOne({ telegramId: userId.toString() });
    if (!resident) return res.status(404).json({ success: false, message: 'Пользователь не найден' });

    // Сохраняем телефон в профиле
    resident.phone = phone.toString();
    await resident.save();

    // Если есть активная пара — передаём номер партнёру в его профиль
    let sentToPartner = false;
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    if (resident.lastRandomCoffeePartner?.telegramId && resident.lastRandomCoffeeMatch && resident.lastRandomCoffeeMatch > twoWeeksAgo) {
      const partnerTelegramId = resident.lastRandomCoffeePartner.telegramId;
      const partner = await Resident.findOne({ telegramId: partnerTelegramId });
      if (partner) {
        partner.lastRandomCoffeePartnerSharedPhone = phone.toString();
        await partner.save();
        sentToPartner = true;
      }
    }

    res.json({ success: true, message: 'Номер сохранён', sentToPartner });
  } catch (err) {
    console.error('Ошибка share-phone:', err);
    res.status(500).json({ success: false, message: 'Внутренняя ошибка сервера' });
  }
});

// GET /api/random-coffee/pairs-status - ���������� � �����
router.get('/pairs-status', async (req, res) => {
  try {
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    
    const totalActive = await Resident.countDocuments({ 
      status_for_miniapp: 'active',
      role: { $ne: 'editor' }
    });

    const withActivePairs = await Resident.countDocuments({
      status_for_miniapp: 'active',
      role: { $ne: 'editor' },
      lastRandomCoffeeMatch: { $gt: twoWeeksAgo }
    });

    const withoutActivePairs = totalActive - withActivePairs;

    const withGreeting = await Resident.countDocuments({ 
      status_for_miniapp: 'active',
      role: { $ne: 'editor' },
      greetingForRandomCoffee: { $ne: '', $exists: true }
    });

    const lastRound = await Resident.findOne({
      lastRandomCoffeeMatch: { $exists: true }
    }).sort({ lastRandomCoffeeMatch: -1 }).select('lastRandomCoffeeMatch');

    const lastRoundDate = lastRound?.lastRandomCoffeeMatch;
    const nextRoundDate = lastRoundDate 
      ? new Date(lastRoundDate.getTime() + 14 * 24 * 60 * 60 * 1000)
      : null;

    res.json({
      success: true,
      status: {
        totalActive,
        withActivePairs,
        withoutActivePairs,
        withGreeting,
        readyForPairing: withGreeting,
        lastRoundDate,
        nextRoundDate,
        daysUntilNextRound: nextRoundDate 
          ? Math.ceil((nextRoundDate - Date.now()) / (24 * 60 * 60 * 1000))
          : null
      }
    });
  } catch (err) {
    console.error('? ������ ��������� ������� ���:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// GET /api/random-coffee/current-pairs - ������� ����
router.get('/current-pairs', async (req, res) => {
  try {
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    
    const residents = await Resident.find({
      lastRandomCoffeeMatch: { $gt: twoWeeksAgo },
      role: { $ne: 'editor' }
    }).select('name username telegramId greetingForRandomCoffee lastRandomCoffeeMatch lastRandomCoffeePartner');

    const pairs = [];
    const processedIds = new Set();

    for (const resident of residents) {
      if (processedIds.has(resident.telegramId)) continue;

      const partnerId = resident.lastRandomCoffeePartner?.telegramId;
      if (!partnerId) continue;

      processedIds.add(resident.telegramId);
      processedIds.add(partnerId);

      const pairExpiresAt = new Date(resident.lastRandomCoffeeMatch.getTime() + 14 * 24 * 60 * 60 * 1000);
      const daysLeft = Math.ceil((pairExpiresAt - Date.now()) / (24 * 60 * 60 * 1000));

      pairs.push({
        user1: {
          name: resident.name,
          username: resident.username,
          telegramId: resident.telegramId,
          hasGreeting: !!(resident.greetingForRandomCoffee && resident.greetingForRandomCoffee.trim())
        },
        user2: {
          name: resident.lastRandomCoffeePartner.name,
          username: resident.lastRandomCoffeePartner.username,
          telegramId: resident.lastRandomCoffeePartner.telegramId,
          hasGreeting: !!(resident.lastRandomCoffeePartner.greeting && resident.lastRandomCoffeePartner.greeting.trim())
        },
        matchedAt: resident.lastRandomCoffeeMatch,
        expiresAt: pairExpiresAt,
        daysLeft
      });
    }

    res.json({
      success: true,
      totalPairs: pairs.length,
      pairs: pairs.sort((a, b) => new Date(b.matchedAt) - new Date(a.matchedAt))
    });
  } catch (err) {
    console.error('? ������ ��������� ������� ���:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// GET /api/random-coffee/pairs-history - ������� ���
router.get('/pairs-history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    
    const residents = await Resident.find({
      lastRandomCoffeeMatch: { $exists: true },
      role: { $ne: 'editor' }
    })
      .select('name username telegramId lastRandomCoffeeMatch lastRandomCoffeePartner randomCoffeeHistory')
      .sort({ lastRandomCoffeeMatch: -1 })
      .limit(limit);

    res.json({
      success: true,
      totalRecords: residents.length,
      history: residents.map(r => ({
        name: r.name,
        username: r.username,
        telegramId: r.telegramId,
        lastMatchDate: r.lastRandomCoffeeMatch,
        partner: r.lastRandomCoffeePartner ? {
          name: r.lastRandomCoffeePartner.name,
          username: r.lastRandomCoffeePartner.username,
          telegramId: r.lastRandomCoffeePartner.telegramId
        } : null,
        historyCount: r.randomCoffeeHistory?.length || 0,
        history: r.randomCoffeeHistory || []
      }))
    });
  } catch (err) {
    console.error('? ������ ��������� ������� ���:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// POST /api/random-coffee/test-pairs - �������� �������� ���
router.post('/test-pairs', async (req, res) => {
  try {
    console.log('?? �������� �������� ��� Random Coffee...');
    const result = await createAllPairs();
    res.json({
      success: true,
      message: '���� ������� (����)',
      ...result
    });
  } catch (err) {
    console.error('? ������ ��������� �������� ���:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// ===== ENDPOINTS ������� =====

// POST /api/random-coffee/clear-all-pairs - �������� ��� ����
router.post('/clear-all-pairs', async (req, res) => {
  try {
    console.log('??? ������� ���� ��� Random Coffee...');

    const result = await Resident.updateMany(
      {},
      {
        $set: {
          lastRandomCoffeeMatch: null,
          lastRandomCoffeePartner: null
        }
      }
    );

    console.log(`? ������� ���: ${result.modifiedCount} �������������`);

    res.json({
      success: true,
      message: '��� ���� �������',
      usersUpdated: result.modifiedCount
    });
  } catch (err) {
    console.error('? ������ ������� ���:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// POST /api/random-coffee/clear-history - �������� ������� ���������
router.post('/clear-history', async (req, res) => {
  try {
    console.log('??? ������� ������� ��������� Random Coffee...');

    const result = await Resident.updateMany(
      {},
      {
        $set: {
          randomCoffeeHistory: []
        }
      }
    );

    console.log(`? ������� �������: ${result.modifiedCount} �������������`);

    res.json({
      success: true,
      message: '������� ��������� �������',
      usersUpdated: result.modifiedCount
    });
  } catch (err) {
    console.error('? ������ ������� �������:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// POST /api/random-coffee/reset-all - ������ �����
router.post('/reset-all', async (req, res) => {
  try {
    console.log('?? ������ ����� Random Coffee (���� + ������� + �����������)...');

    const result = await Resident.updateMany(
      {},
      {
        $set: {
          lastRandomCoffeeMatch: null,
          lastRandomCoffeePartner: null,
          randomCoffeeHistory: [],
          greetingForRandomCoffee: ''
        }
      }
    );

    console.log(`? ������ �����: ${result.modifiedCount} �������������`);

    res.json({
      success: true,
      message: '������ ����� Random Coffee ��������',
      usersUpdated: result.modifiedCount,
      reset: {
        pairsCleared: true,
        historyCleared: true,
        greetingsCleared: true
      }
    });
  } catch (err) {
    console.error('? ������ ������� ������:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// POST /api/random-coffee/reset-without-greetings - ����� ��� + �������
router.post('/reset-without-greetings', async (req, res) => {
  try {
    console.log('?? ����� Random Coffee (���� + �������, ����������� ��������)...');

    const result = await Resident.updateMany(
      {},
      {
        $set: {
          lastRandomCoffeeMatch: null,
          lastRandomCoffeePartner: null,
          randomCoffeeHistory: []
        }
      }
    );

    console.log(`? �����: ${result.modifiedCount} �������������`);

    res.json({
      success: true,
      message: '���� � ������� �������. ����������� ���������.',
      usersUpdated: result.modifiedCount,
      reset: {
        pairsCleared: true,
        historyCleared: true,
        greetingsCleared: false
      }
    });
  } catch (err) {
    console.error('? ������ ������:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// ===== ������� �������� ��� =====

async function createAllPairs() {
  try {
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    
    const allActive = await Resident.find({
      status_for_miniapp: 'active',
      role: { $nin: ['editor', 'admin'] }
    }).select('telegramId name username greetingForRandomCoffee lastRandomCoffeeMatch randomCoffeeHistory role');

    console.log(`?? ����� �������� ������������� (��� ����������): ${allActive.length}`);

    if (allActive.length < 2) {
      return { 
        pairsCreated: 0, 
        usersLeft: allActive.length,
        message: '������������ ������������� ��� �������� ���'
      };
    }

    let availableUsers = allActive.filter(user => {
      if (!user.lastRandomCoffeeMatch) return true;
      return user.lastRandomCoffeeMatch <= twoWeeksAgo;
    });

    console.log(`? ��������� ��� ����� ����: ${availableUsers.length}`);

    if (availableUsers.length === 0) {
      console.log(`?? ��� ������������ � �������� �����.`);
      return {
        pairsCreated: 0,
        usersLeft: 0,
        totalUsers: allActive.length,
        message: '��� ������������ ��� � �����. ����������� "������ �����" ����� ������� ����� ����.',
        allInPairs: true
      };
    }

    const shuffled = shuffleArray([...availableUsers]);
    
    let pairsCreated = 0;
    const paired = new Set();
    const matchDate = new Date();
    const createdPairs = [];

    for (let i = 0; i < shuffled.length - 1; i++) {
      if (paired.has(shuffled[i].telegramId)) continue;
      
      let partner = null;
      for (let j = i + 1; j < shuffled.length; j++) {
        if (paired.has(shuffled[j].telegramId)) continue;
        
        const candidate = shuffled[j];
        const userHistory = shuffled[i].randomCoffeeHistory || [];
        
        if (!userHistory.includes(String(candidate.telegramId))) {
          partner = candidate;
          break;
        }
      }

      if (!partner) {
        for (let j = i + 1; j < shuffled.length; j++) {
          if (paired.has(shuffled[j].telegramId)) continue;
          partner = shuffled[j];
          
          await Resident.updateOne(
            { telegramId: shuffled[i].telegramId },
            { $set: { randomCoffeeHistory: [] } }
          );
          console.log(`?? ������� ��������: ${shuffled[i].name}`);
          break;
        }
      }

      if (!partner) continue;

      const user1 = shuffled[i];
      const user2 = partner;

      const partnerForUser1 = {
        telegramId: user2.telegramId,
        name: user2.name,
        username: user2.username,
        greeting: user2.greetingForRandomCoffee || ''
      };

      const partnerForUser2 = {
        telegramId: user1.telegramId,
        name: user1.name,
        username: user1.username,
        greeting: user1.greetingForRandomCoffee || ''
      };

      await Resident.updateOne(
        { telegramId: user1.telegramId },
        {
          $set: {
            lastRandomCoffeeMatch: matchDate,
            lastRandomCoffeePartner: partnerForUser1
          },
          $addToSet: { randomCoffeeHistory: String(user2.telegramId) }
        }
      );

      await Resident.updateOne(
        { telegramId: user2.telegramId },
        {
          $set: {
            lastRandomCoffeeMatch: matchDate,
            lastRandomCoffeePartner: partnerForUser2
          },
          $addToSet: { randomCoffeeHistory: String(user1.telegramId) }
        }
      );

      paired.add(user1.telegramId);
      paired.add(user2.telegramId);
      pairsCreated++;
      
      createdPairs.push({
        user1: user1.name,
        user2: user2.name
      });

      console.log(`?? ���� �������: ${user1.name} -? ${user2.name}`);
    }

    const usersLeft = shuffled.length - (pairsCreated * 2);

    console.log(`? ������� ���: ${pairsCreated}, ��� ����: ${usersLeft}`);

    return {
      pairsCreated,
      usersLeft,
      totalUsers: shuffled.length,
      createdPairs,
      matchDate,
      nextRoundDate: new Date(matchDate.getTime() + 14 * 24 * 60 * 60 * 1000)
    };

  } catch (err) {
    console.error('? ������ � createAllPairs:', err);
    throw err;
  }
}

// ������� ������������� (Fisher-Yates)
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// ===== ENDPOINTS ������� =====

// POST /api/random-coffee/clear-all-pairs - �������� ��� ����
router.post('/clear-all-pairs', async (req, res) => {
  try {
    console.log('??? ������� ���� ��� Random Coffee...');

    const result = await Resident.updateMany(
      {},
      {
        $set: {
          lastRandomCoffeeMatch: null,
          lastRandomCoffeePartner: null
        }
      }
    );

    console.log(`? ������� ���: ${result.modifiedCount} �������������`);

    res.json({
      success: true,
      message: '��� ���� �������',
      usersUpdated: result.modifiedCount
    });
  } catch (err) {
    console.error('? ������ ������� ���:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// POST /api/random-coffee/clear-history - �������� ������� ���������
router.post('/clear-history', async (req, res) => {
  try {
    console.log('??? ������� ������� ��������� Random Coffee...');

    const result = await Resident.updateMany(
      {},
      {
        $set: {
          randomCoffeeHistory: []
        }
      }
    );

    console.log(`? ������� �������: ${result.modifiedCount} �������������`);

    res.json({
      success: true,
      message: '������� ��������� �������',
      usersUpdated: result.modifiedCount
    });
  } catch (err) {
    console.error('? ������ ������� �������:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// POST /api/random-coffee/reset-all - ������ �����
router.post('/reset-all', async (req, res) => {
  try {
    console.log('?? ������ ����� Random Coffee (���� + ������� + �����������)...');

    const result = await Resident.updateMany(
      {},
      {
        $set: {
          lastRandomCoffeeMatch: null,
          lastRandomCoffeePartner: null,
          randomCoffeeHistory: [],
          greetingForRandomCoffee: ''
        }
      }
    );

    console.log(`? ������ �����: ${result.modifiedCount} �������������`);

    res.json({
      success: true,
      message: '������ ����� Random Coffee ��������',
      usersUpdated: result.modifiedCount,
      reset: {
        pairsCleared: true,
        historyCleared: true,
        greetingsCleared: true
      }
    });
  } catch (err) {
    console.error('? ������ ������� ������:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

// POST /api/random-coffee/reset-without-greetings - ����� ��� + �������
router.post('/reset-without-greetings', async (req, res) => {
  try {
    console.log('?? ����� Random Coffee (���� + �������, ����������� ��������)...');

    const result = await Resident.updateMany(
      {},
      {
        $set: {
          lastRandomCoffeeMatch: null,
          lastRandomCoffeePartner: null,
          randomCoffeeHistory: []
        }
      }
    );

    console.log(`? �����: ${result.modifiedCount} �������������`);

    res.json({
      success: true,
      message: '���� � ������� �������. ����������� ���������.',
      usersUpdated: result.modifiedCount,
      reset: {
        pairsCleared: true,
        historyCleared: true,
        greetingsCleared: false
      }
    });
  } catch (err) {
    console.error('? ������ ������:', err);
    res.status(500).json({ success: false, message: '������ �������' });
  }
});

module.exports = router;