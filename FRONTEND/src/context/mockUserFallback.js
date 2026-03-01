// Fallback demo user when backend is unavailable (e.g. Netlify preview without backend)
export const MOCK_USER = {
  success: true,
  user: {
    telegramId: '999999999',
    name: 'Александр Волков',
    username: 'alexvolkov',
    city: 'Москва',
    sphere: 'Инвестиции',
    status_for_miniapp: 'active',
    subscriptionExpires: '2027-01-01T00:00:00.000Z',
    role: 'member',
  },
};
