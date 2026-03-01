// src/context/UserContext.jsx
import React, { createContext, useState, useEffect } from 'react';
import { apiService } from '../services/api';

export const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // === ЗАГРУЗКА ПРОФИЛЯ ПРИ СТАРТЕ ===
  useEffect(() => {
    const initUser = async () => {
      // DEMO: bypass Telegram check for browser preview
      const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user
        || { id: 999999999, first_name: 'Demo', last_name: 'User', username: 'demouser' };
      const telegramId = tgUser.id.toString();

      try {
        console.log(`Загружаем профиль для userId: ${telegramId}`);

        // Сначала синхронизируем (чтобы создать/обновить)
        await apiService.syncUser({
          userId: telegramId,
          name: tgUser.first_name + (tgUser.last_name ? ' ' + tgUser.last_name : ''),
          username: tgUser.username || null
        });

        // Затем получаем полный профиль
        const profileResponse = await apiService.getProfile(telegramId);
        
        if (profileResponse && profileResponse.success) {
          setUser(profileResponse.user);
          console.log('Профиль загружен:', profileResponse.user);
        } else {
          // Нет бэкенда — используем демо-данные
          const { MOCK_USER } = await import('./mockUserFallback');
          setUser({ ...MOCK_USER.user, telegramId });
        }
      } catch (err) {
        console.error('Ошибка инициализации пользователя, используем демо:', err);
        // Бэкенд недоступен — показываем демо-данные
        const { MOCK_USER } = await import('./mockUserFallback');
        setUser({ ...MOCK_USER.user, telegramId });
      } finally {
        setLoading(false);
      }
    };

    initUser();
  }, []);

  return (
    <UserContext.Provider value={{ user, setUser, loading }}>
      {children}
    </UserContext.Provider>
  );
};