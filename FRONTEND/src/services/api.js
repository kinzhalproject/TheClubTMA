import axios from 'axios';
import { MOCK_USER, MOCK_EVENTS, MOCK_RESIDENTS, MOCK_PROFILE } from '../mocks/mockData';

// Demo mode: explicit flag, no Telegram WebApp, OR no real user (preview in browser)
const _tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
const IS_DEMO = process.env.REACT_APP_DEMO_MODE === 'true'
  || !window.Telegram?.WebApp
  || !_tgUser?.id;

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 100000,
});

// Логирование запросов
const logRequest = (config) => {
  console.log('API Request:',
      (config?.method || 'UNKNOWN').toUpperCase(),
      config.url,
      'params:', config.params || {},
      'data:', config.data || {}
  );
  return config;
};

// Логирование ответов
const logResponse = (response) => {
  console.log('API Response:',
      response.status,
      response.config.url,
      'data:', response.data
  );
  return response;
};

// Логирование ошибок
const logError = (error) => {
  if (error.config) {
    console.error('API Error:',
        error.config.url,
        error.message,
        error.response?.status,
        error.response?.data || {}
    );
  } else {
    console.error('API Error (No Config):', error.message);
  }

  if (error.response?.status === 401) {
    console.log('Unauthorized - user not authenticated');
  }

  return Promise.reject(error);
};

// Применяем интерцепторы
api.interceptors.request.use(logRequest, logError);
api.interceptors.response.use(logResponse, logError);

export const apiService = {

  // === ПРОФИЛЬ ===
  syncUser: (data) => IS_DEMO
      ? Promise.resolve(MOCK_USER)
      : api.post('/api/profile/sync', data || {}).then(res => res.data).catch(logError),

  getProfile: (telegramId) => IS_DEMO
      ? Promise.resolve(MOCK_PROFILE)
      : api.get('/api/profile', { params: { userId: telegramId } }).then(res => res.data).catch(logError),

  updateProfile: (data) =>
      api.put('/api/profile', data || {})
          .then(res => res.data)
          .catch(logError),


  // === ПОДПИСКА ===
  checkSubscription: (telegramId) =>
      api.post('/api/subscription/check', {
        telegramId: telegramId?.toString() || ''
      })
          .then(res => res.data)
          .catch(logError),


  // === СОБЫТИЯ ===
  getEvents: (telegramId) => {
    console.log('getEvents called for userId:', telegramId);
    if (IS_DEMO) return Promise.resolve(MOCK_EVENTS);
    return api.get('/api/events', { params: { userId: telegramId } })
        .then(res => {
          console.log('getEvents response:', res.data);
          return res.data;
        })
        .catch(() => {
          console.warn('getEvents failed — using mock data');
          return MOCK_EVENTS;
        });
  },

  getEventById: (eventId, telegramId) => {
    console.log(`getEventById called: eventId=${eventId}, userId=${telegramId}`);
    if (IS_DEMO) {
      const found = (MOCK_EVENTS.data || []).find(e => e._id === eventId);
      return Promise.resolve(found || MOCK_EVENTS.data[0] || null);
    }
    return api.get(`/api/events/${eventId}`, {
      params: { userId: telegramId }
    })
        .then(res => {
          console.log('getEventById response:', res.data);
          return res.data;
        })
        .catch(() => {
          console.warn('getEventById failed — using mock data');
          return (MOCK_EVENTS.data || []).find(e => e._id === eventId) || MOCK_EVENTS.data[0] || null;
        });
  },

  addEvent: (formData) => {
    console.log('addEvent called with formData keys:', Array.from(formData.keys()));
    return api.post('/api/events', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      }
    })
        .then(res => {
          console.log('addEvent response:', res.data);
          return res.data;
        })
        .catch(logError);
  },

  deleteEvent: (eventId, userId) => {
    console.log(`deleteEvent called for eventId: ${eventId}, userId: ${userId}`);
    return api.delete(`/api/events/${eventId}`, {
      data: { userId: String(userId) }
    })
        .then(res => {
          console.log('deleteEvent response:', res.data);
          return res.data;
        })
        .catch(logError);
  },

  registerForEvent: (eventId, userId, name, username) => {
    console.log(`Registering user ${userId} (${name}) for event ${eventId}`);
    return api.post(`/api/events/${eventId}/register`, {
      userId: String(userId),
      name: name || 'Пользователь',
      username: username || null
    })
        .then(res => {
          console.log('Registration response:', res.data);
          return res.data;
        })
        .catch(logError);
  },


  // === ПЛАТЕЖИ ===
  createProdamusPayment: (data) => {
    console.log('createProdamusPayment called with data:', data);
    return api.post('/api/payments/create-prodamus', data)
        .then(res => {
          console.log('createProdamusPayment response:', res.data);
          return res.data;
        })
        .catch(logError);
  },

  checkEventPayment: (eventId, userId) => {
    console.log('checkEventPayment called:', { eventId, userId });
    return api.get('/api/payments/check-event-payment', {
      params: { eventId, userId }
    })
        .then(res => {
          console.log('checkEventPayment response:', res.data);
          return res.data;
        })
        .catch(logError);
  },


  // === РЕЗИДЕНТЫ ===
  getResidents: (params = {}) => IS_DEMO
      ? Promise.resolve(MOCK_RESIDENTS)
      : api.get('/api/residents', { params }).then(res => res.data).catch(() => {
          console.warn('getResidents failed — using mock data');
          return MOCK_RESIDENTS;
        }),

  getResident: (telegramId) =>
      api.get(`/api/residents/${telegramId}`)
          .then(res => res.data)
          .catch(logError),


  // === УТИЛИТЫ ===
  healthCheck: () =>
      api.get('/api/health')
          .then(res => res.data)
          .catch(logError),

  logDebug: (logData) =>
      api.post('/api/debug/log', logData || {})
          .then(res => res.data)
          .catch(err => {
            console.error('logDebug failed:', err.message);
            return null;
          }),


  // === RANDOM COFFEE ===
  saveRandomCoffeeGreeting: (data) => {
    console.log('saveRandomCoffeeGreeting called with data:', data);
    return api.post('/api/random-coffee/save-greeting', data || {})
        .then(res => res.data)
        .catch(logError);
  },

  getRandomCoffeeStatus: (userId) => {
    console.log('getRandomCoffeeStatus called for userId:', userId);
    return api.get(`/api/random-coffee/my-status/${userId}`)
        .then(res => res.data)
        .catch(logError);
  },

  shareRandomCoffeePhone: (data) => {
    console.log('shareRandomCoffeePhone called with data:', data);
    return api.post('/api/random-coffee/share-phone', data || {})
        .then(res => res.data)
        .catch(logError);
  },

  createRandomCoffeePairs: () => {
    console.log('createRandomCoffeePairs called');
    return api.post('/api/random-coffee/create-pairs')
        .then(res => res.data)
        .catch(logError);
  },

  getRandomCoffeeStats: () => {
    console.log('getRandomCoffeeStats called');
    return api.get('/api/random-coffee/stats')
        .then(res => res.data)
        .catch(logError);
  },

  // === RANDOM COFFEE - АДМИН МЕТОДЫ ===
  getRandomCoffeePairsStatus: () => {
    console.log('getRandomCoffeePairsStatus called');
    return api.get('/api/random-coffee/pairs-status')
        .then(res => res.data)
        .catch(logError);
  },

  getRandomCoffeeCurrentPairs: () => {
    console.log('getRandomCoffeeCurrentPairs called');
    return api.get('/api/random-coffee/current-pairs')
        .then(res => res.data)
        .catch(logError);
  },

  getRandomCoffeePairsHistory: (limit = 50) => {
    console.log('getRandomCoffeePairsHistory called');
    return api.get('/api/random-coffee/pairs-history', { params: { limit } })
        .then(res => res.data)
        .catch(logError);
  },

  testCreateRandomCoffeePairs: () => {
    console.log('testCreateRandomCoffeePairs called (MANUAL TEST)');
    return api.post('/api/random-coffee/test-pairs')
        .then(res => res.data)
        .catch(logError);
  },
  // Добавить в apiService (раздел === RANDOM COFFEE ===)



  // === RANDOM COFFEE - ОЧИСТКА ===

  clearAllRandomCoffeePairs: () => {
    console.log('clearAllRandomCoffeePairs called');
    return api.post('/api/random-coffee/clear-all-pairs')
        .then(res => res.data)
        .catch(logError);
  },

  clearRandomCoffeeHistory: () => {
    console.log('clearRandomCoffeeHistory called');
    return api.post('/api/random-coffee/clear-history')
        .then(res => res.data)
        .catch(logError);
  },

  resetRandomCoffeeAll: () => {
    console.log('resetRandomCoffeeAll called (full reset with greetings)');
    return api.post('/api/random-coffee/reset-all')
        .then(res => res.data)
        .catch(logError);
  },

  resetRandomCoffeeWithoutGreetings: () => {
    console.log('resetRandomCoffeeWithoutGreetings called');
    return api.post('/api/random-coffee/reset-without-greetings')
        .then(res => res.data)
        .catch(logError);
  },

};

export default apiService;