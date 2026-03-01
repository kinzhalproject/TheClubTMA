import React, { useState, useEffect, useCallback, useRef, useContext } from 'react';
import { Box, Typography, Button, CircularProgress, Container } from '@mui/material';
import { apiService } from '../services/api';
import { UserContext } from '../context/UserContext';

const SubscriptionGuard = ({ children }) => {
  const { setUser } = useContext(UserContext);
  const [hasAccess, setHasAccess] = useState(null);
  const [loading, setLoading] = useState(true);
  const isCheckingRef = useRef(false);
  const hasCheckedRef = useRef(false);

  const checkAndSyncUser = useCallback(async () => {
    console.log("🔐 SubscriptionGuard: checkAndSyncUser начата");
    if (isCheckingRef.current || hasCheckedRef.current) {
      console.log("🔐 SubscriptionGuard: Проверка уже выполняется или уже выполнена, выходим");
      return;
    }

    isCheckingRef.current = true;
    let telegramId = null;

    try {
      console.log('🔐 === SUBSCRIPTION GUARD CHECK START (DB Only) ===');
      const tg = window.Telegram?.WebApp;
      // DEMO: allow browser access without Telegram
      const initDataUnsafe = tg?.initDataUnsafe || {};
      const initData = tg?.initData || '';
      telegramId = initDataUnsafe?.user?.id;

      // DEMO: fallback id for browser preview without Telegram
      if (!telegramId && !tg) {
        setHasAccess(true);
        setLoading(false);
        isCheckingRef.current = false;
        hasCheckedRef.current = true;
        return;
      }

      if (!telegramId && initData) {
        const params = new URLSearchParams(initData);
        const userStr = params.get('user');
        console.log("🔐 SubscriptionGuard: пытаемся получить ID из initData, userStr =", userStr);
        if (userStr) {
          try {
            const userData = JSON.parse(userStr);
            telegramId = userData.id;
            console.log("🔐 SubscriptionGuard: telegramId из JSON.parse(initData?.user) =", telegramId);
          } catch (e) {
            console.error('🔐 Ошибка парсинга userStr из initData:', e);
          }
        }
      }

      if (!telegramId) {
        console.error('❌ SubscriptionGuard: Нет Telegram ID — пользователь не может быть синхронизирован');
        setHasAccess(false);
        setLoading(false);
        isCheckingRef.current = false;
        return;
      }

      telegramId = telegramId.toString();
      console.log("🔐 SubscriptionGuard: Используем telegramId для API вызовов:", telegramId);

      // 1. Синхронизируем пользователя (обновим имя/никнейм, если нужно)
      console.log("🔐 SubscriptionGuard: Вызов syncUser");
      const syncResponse = await apiService.syncUser({
        userId: telegramId,
        name: initDataUnsafe?.user?.first_name || 'Пользователь',
        username: initDataUnsafe?.user?.username,
      });
      console.log('🔐 ✅ Sync response (сокращённый):', { success: syncResponse?.success, hasTelegramId: !!syncResponse?.data?.user?.telegramId });

      // 2. Получаем профиль (включая статус подписки из БД) - ИСПОЛЬЗУЕМ ТОЛЬКО ЭТОТ ВЫЗОВ
      console.log("🔐 SubscriptionGuard: Вызов getProfile (для получения статуса из БД)");
      const profileResponseData = await apiService.getProfile(telegramId); // Вызов через apiService уже возвращает res.data
      console.log('🔐 🆕 Полный Profile API Response DATA (из apiService):', profileResponseData); // <-- Логируем результат apiService

      // --- ПРОВЕРКА ОТВЕТА ОТ API ---
      if (!profileResponseData || typeof profileResponseData !== 'object') {
        console.error('❌ SubscriptionGuard: Некорректный ответ DATA от /api/profile (через apiService):', profileResponseData);
        throw new Error('Некорректный ответ от сервера при получении профиля');
      }

      const profileData = profileResponseData; // Теперь profileResponseData - это то, что было в res.data

      if (!profileData.success) {
        console.error('❌ SubscriptionGuard: API /api/profile (через apiService) вернул success=false:', profileData);
        throw new Error('Сервер вернул ошибку при получении профиля');
      }

      // Проверяем, есть ли поле user в ответе
      if (profileData.user == null) {
        console.error('❌ SubscriptionGuard: Поле user отсутствует или равно null в ответе /api/profile (через apiService):', profileData);
        throw new Error('Данные пользователя отсутствуют в ответе сервера');
      }
      // ---

      // 3. Извлекаем данные пользователя
      const userData = profileData.user;
      console.log('🔐 ?? SubscriptionGuard: Полученные данные пользователя из профиля:', JSON.stringify(userData, null, 2));

      if (!userData) {
        // Это условие теперь дублирует проверку выше, но оставим для ясности
        console.error("🔐 ?? SubscriptionGuard: userData не определён после getProfile");
        setHasAccess(false);
        setLoading(false);
        isCheckingRef.current = false;
        return;
      }

      // 4. Устанавливаем пользователя в контекст
      console.log('🔐 ?? Setting user in context:', JSON.stringify(userData, null, 2));
      setUser(userData);

      // 5. Определяем hasAccess ТОЛЬКО на основе status_for_miniapp из БД
      // Проверим, активна ли подписка на основе статуса и, опционально, срока действия
      const dbStatus = userData.status_for_miniapp;
      const expiresAt = userData.subscriptionExpires;
      const now = new Date();

      let isDbSubscriptionActive = dbStatus === 'active';
      // Дополнительно проверим срок, если он указан
      if (isDbSubscriptionActive && expiresAt) {
        const expirationDate = new Date(expiresAt);
        if (expirationDate < now) {
          console.log("🔐 ?? Подписка в БД активна, но срок истёк. Считаем как inactive.");
          isDbSubscriptionActive = false;
        }
      }

      console.log('🔐 ?? SubscriptionGuard: dbStatus из БД =', dbStatus);
      console.log('🔐 ?? SubscriptionGuard: expiresAt из БД =', expiresAt);
      console.log('🔐 ?? SubscriptionGuard: isDbSubscriptionActive (на основе БД) =', isDbSubscriptionActive);

      setHasAccess(isDbSubscriptionActive);
      hasCheckedRef.current = true;
      console.log('🔐 ?? SubscriptionGuard: hasAccess установлен в', isDbSubscriptionActive);

    } catch (error) {
      console.error('🔐 ❌ Ошибка в SubscriptionGuard (DB Only):', error.message, error.stack);
      setHasAccess(false); // В случае ошибки, блокируем доступ
    } finally {
      setLoading(false);
      isCheckingRef.current = false;
      console.log("🔐 SubscriptionGuard: checkAndSyncUser завершена, loading=false, isCheckingRef=false");
    }
  }, [setUser]);

  useEffect(() => {
    console.log("🔐 SubscriptionGuard: useEffect сработал");
    checkAndSyncUser();
  }, [checkAndSyncUser]);

  if (loading) {
    console.log("🔐 SubscriptionGuard: Отображение индикатора загрузки");
    return (
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mt: 4 }}>
          <CircularProgress size={60} />
          <Typography variant="h6" sx={{ mt: 2 }}>
            Загружаем профиль...
          </Typography>
        </Box>
      </Container>
    );
  }

  if (!hasAccess) {
    console.log("🔐 SubscriptionGuard: Отображение экрана 'Нужна подписка', hasAccess =", hasAccess);
    return (
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Box sx={{ textAlign: 'center', mt: 4, p: 4, borderRadius: 2, backgroundColor: 'background.paper', boxShadow: 1 }}>
          <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', mb: 2 }}>
            Откройте наше приложение в телеграм
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Для доступа к приложению необходима активная подписка
          </Typography>
          <Button
            variant="contained"
            size="large"
            onClick={() => {
              if (window.Telegram?.WebApp?.openTelegramLink) {
                window.Telegram.WebApp.openTelegramLink('https://t.me/go_500club_bot?start=link_account');
              } else {
                // tg:// — открывает Telegram-приложение, не браузер
                window.location.href = 'tg://resolve?domain=go_500club_bot&start=link_account';
              }
            }}
            sx={{ py: 1.5, px: 4, borderRadius: 2, fontWeight: 'bold' }}
          >
            открыть в телеграм
          </Button>
        </Box>
      </Container>
    );
  }

  console.log("🔐 SubscriptionGuard: Доступ разрешён, рендерим children");
  return <>{children}</>;
};

export default SubscriptionGuard;