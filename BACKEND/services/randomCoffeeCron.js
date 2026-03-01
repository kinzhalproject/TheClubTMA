// backend/services/randomCoffeeCron.js
const cron = require('node-cron');
const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:5000';

// Расписание: каждый понедельник в 10:00 (UTC)
// '0 10 * * 1' = в 10:00 каждый понедельник
const SCHEDULE = '0 10 * * 1'; // Понедельник в 10:00

let lastRunDate = null; // Отслеживаем последний запуск

function startRandomCoffeeCron() {
  console.log('?? Random Coffee Cron запущен');
  console.log(`?? Расписание: каждый понедельник в 10:00 UTC (cron: ${SCHEDULE})`);
  console.log(`? Пары создаются автоматически каждые 2 недели`);

  cron.schedule(SCHEDULE, async () => {
    const now = new Date();
    const currentWeek = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 1)) / (7 * 24 * 60 * 60 * 1000));
    
    // Запускаем только на четные недели (каждые 2 недели)
    if (currentWeek % 2 === 0) {
      console.log(`\n? Запуск создания пар Random Coffee... (неделя ${currentWeek})`);
      try {
        const response = await axios.post(`${API_URL}/api/random-coffee/create-pairs`);
        
        console.log('? Пары успешно созданы:');
        console.log(`   ?? Создано пар: ${response.data.pairsCreated}`);
        console.log(`   ?? Без пары: ${response.data.usersLeft}`);
        console.log(`   ?? Всего участников: ${response.data.totalUsers}`);
        console.log(`   ?? Следующий раунд: ${response.data.nextRoundDate}`);
        
        lastRunDate = now;

        // TODO: Отправить уведомления в Telegram
        // await sendTelegramNotification(response.data);
      } catch (error) {
        console.error('? Ошибка при создании пар:');
        console.error('   ', error.response?.data || error.message);
      }
    } else {
      console.log(`?? Пропускаем эту неделю (неделя ${currentWeek}). Следующий запуск через неделю.`);
    }
  });

  // Для тестирования - раскомментируйте для запуска каждые 2 минуты
  // Раскомментируйте ТОЛЬКО для тестирования!
  /*
  console.log('\n?? ТЕСТОВОЕ РАСПИСАНИЕ: каждые 2 минуты');
  cron.schedule('* * * * *', async () => {
    console.log('?? Тестовый запуск создания пар...');
    try {
      const response = await axios.post(`${API_URL}/api/random-coffee/create-pairs`);
      console.log('? Тестовый запуск успешен:', response.data);
    } catch (error) {
      console.error('? Ошибка тестового запуска:', error.message);
    }
  });
  */

  console.log('? Cron сервис готов к работе\n');
}

// Функция для отправки уведомлений в Telegram (опционально)
async function sendTelegramNotification(data) {
  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;

    if (!botToken || !chatId) {
      console.log('?? Telegram токен или chat ID не установлены');
      return;
    }

    const message = `
?? Random Coffee раунд завершен!

?? Результаты:
• Создано пар: ${data.pairsCreated}
• Без пары: ${data.usersLeft}
• Всего участников: ${data.totalUsers}

? Следующий раунд: ${new Date(data.nextRoundDate).toLocaleDateString('ru-RU')}
    `.trim();

    await axios.post(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      chat_id: chatId,
      text: message,
      parse_mode: 'HTML'
    });

    console.log('? Уведомление отправлено в Telegram');
  } catch (error) {
    console.error('? Ошибка отправки Telegram уведомления:', error.message);
  }
}

// Функция для ручного запуска пар (для тестирования)
async function triggerRandomCoffeePairs() {
  console.log('?? Ручной запуск создания пар Random Coffee...');
  try {
    const response = await axios.post(`${API_URL}/api/random-coffee/create-pairs`);
    console.log('? Пары успешно созданы:', response.data);
    return response.data;
  } catch (error) {
    console.error('? Ошибка:', error.response?.data || error.message);
    throw error;
  }
}

module.exports = { 
  startRandomCoffeeCron,
  triggerRandomCoffeePairs,
  sendTelegramNotification
};