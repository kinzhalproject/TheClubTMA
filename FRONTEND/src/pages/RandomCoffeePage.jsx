// src/pages/RandomCoffeePage.jsx
import React, { useState, useContext, useEffect, useRef } from 'react';
import {
  Container, Box, Typography, TextField, Button, Alert,
  Card, CardContent, Chip, CircularProgress, IconButton, Tooltip
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import SettingsIcon from '@mui/icons-material/Settings';
import { apiService } from '../services/api';
import { UserContext } from '../context/UserContext';
import HeaderBar from '../components/HeaderBar';
import BottomBar from '../components/BottomBar';

const RandomCoffeePage = () => {
  const { user, setUser } = useContext(UserContext);
  const theme = useTheme();
  const navigate = useNavigate();
  const pollIntervalRef = useRef(null);

  const [greeting, setGreeting] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [phone, setPhone] = useState('');
  const [phoneSending, setPhoneSending] = useState(false);

  const [status, setStatus] = useState({
    hasActivePair: false,
    hasGreeting: false,
    greetingIsLocked: false,
    partner: null,
    pairExpiresAt: null,
    daysUntilNewPair: null
  });

  const isEditor = user?.role === 'editor' || user?.role === 'admin';

  useEffect(() => {
    loadStatus();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.telegramId]);

  // Периодический опрос статуса с оптимизацией
  useEffect(() => {
    if (!status.hasActivePair || !user?.telegramId) {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      return;
    }

    // Загружаем сразу при активной паре
    const poll = () => {
      apiService.getRandomCoffeeStatus(user.telegramId)
          .then(response => {
            if (response.success) {
              setStatus(prev => {
                // Сравниваем перед обновлением, чтобы избежать лишних изменений
                if (JSON.stringify(prev) !== JSON.stringify(response)) {
                  return response;
                }
                return prev;
              });
            }
          })
          .catch(err => console.error('Ошибка при опросе:', err));
    };

    pollIntervalRef.current = setInterval(poll, 5000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [status.hasActivePair, user?.telegramId]);

  const loadStatus = async () => {
    try {
      setLoading(true);
      const response = await apiService.getRandomCoffeeStatus(user.telegramId);
      if (response.success) {
        setStatus(response);
        setGreeting(response.greeting || '');
      }
    } catch (err) {
      console.error('Ошибка загрузки статуса:', err);
      setError('Не удалось загрузить статус');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGreeting = async () => {
    if (!user?.telegramId) return setError('Ошибка авторизации');
    if (!greeting.trim()) return setError('Напишите приветствие');
    if (greeting === status.greeting) return setError('Нет изменений');

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await apiService.saveRandomCoffeeGreeting({
        userId: user.telegramId,
        greeting: greeting.substring(0, 500)
      });

      if (response.success) {
        setSuccess('Приветствие сохранено!');
        setStatus(prev => ({
          ...prev,
          hasGreeting: true
        }));
        setUser(prev => ({
          ...prev,
          greetingForRandomCoffee: greeting.substring(0, 500)
        }));
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message;
      setError(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleUsernameClick = (username, telegramId) => {
    if (!username && !telegramId) return;

    // Очищаем юзернейм от @
    const cleanUsername = username?.replace('@', '').trim();

    // Если есть юзернейм, используем его
    if (cleanUsername) {
      window.open(`https://t.me/${cleanUsername}`, '_blank');
    // } else if (telegramId) {
    //   // Если нет юзернейма, используем ID
    //   const link = `tg://user?id=${telegramId}`;
    //   window.Telegram.WebApp.openLink(link);
    }
  };

  // Валидация и форматирование номера телефона
  const validateAndFormatPhone = (phoneStr) => {
    let cleaned = phoneStr.replace(/\D/g, ''); // Удаляем всё кроме цифр

    // Если начинается с 8, заменяем на 7
    if (cleaned.startsWith('8')) {
      cleaned = '7' + cleaned.slice(1);
    }

    // Если нет кода страны, добавляем 7
    if (!cleaned.startsWith('7') && cleaned.length === 10) {
      cleaned = '7' + cleaned;
    }

    return cleaned.length === 11 && cleaned.startsWith('7') ? '+' + cleaned : null;
  };

  const handleSharePhone = async () => {
    if (!user?.telegramId) return setError('Ошибка авторизации');

    const formattedPhone = validateAndFormatPhone(phone);
    if (!formattedPhone) {
      return setError('Введите корректный номер (79xxxxxxxxx или +79xxxxxxxxx)');
    }

    setPhoneSending(true);
    setError(null);
    try {
      const res = await apiService.shareRandomCoffeePhone({
        userId: user.telegramId,
        phone: formattedPhone
      });
      if (res.success) {
        setSuccess('Номер сохранён. Если у вас есть активная пара — партнёр скоро увидит ссылку.');
        setPhone('');
        setTimeout(() => setSuccess(null), 4000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message;
      setError(errorMsg);
    } finally {
      setPhoneSending(false);
    }
  };

  const handleAdminPanel = () => {
    navigate('/admin/random-coffee');
  };

  if (loading) {
    return (
        <Container maxWidth="md" sx={{ py: 2, pb: 8 }}>
          <HeaderBar title="Сlub 500⚡️" />
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', mt: 6, gap: 2 }}>
            <CircularProgress sx={{ color: theme.palette.primary.main }} size={48} thickness={4} />
            <Typography sx={{ color: theme.palette.primary.main, fontWeight: 600 }}>Загрузка...</Typography>
          </Box>
          <BottomBar />
        </Container>
    );
  }

  if (!user) {
    return (
        <Container maxWidth="md" sx={{ py: 2, pb: 8 }}>
          <HeaderBar title="Сlub 500⚡️" />
          <Alert severity="error">Требуется авторизация</Alert>
          <BottomBar />
        </Container>
    );
  }

  return (
      <Container maxWidth="md" sx={{ py: 2, pb: 8 }}>
        <HeaderBar title="Сlub 500⚡️" />

        {/* Заголовок с кнопкой админ-панели */}
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative', mb: 3 }}>
          <Typography
              variant="h4"
              sx={{
                mt: 2,
                textAlign: 'center',
                fontWeight: 700,
                background: `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                letterSpacing: 2,
                flex: 1
              }}
          >
            RANDOM COFFEE
          </Typography>

          {/* Кнопка админ-панели (видна только редакторам) */}
          {isEditor && (
              <Tooltip title="Админ-панель Random Coffee">
                <IconButton
                    onClick={handleAdminPanel}
                    sx={{
                      position: 'absolute',
                      right: 0,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: theme.palette.primary.main,
                      backgroundColor: `${theme.palette.primary.main}15`,
                      '&:hover': {
                        backgroundColor: `${theme.palette.primary.main}25`,
                        transform: 'translateY(-50%) scale(1.1)'
                      },
                      transition: 'all 0.3s ease'
                    }}
                >
                  <SettingsIcon />
                </IconButton>
              </Tooltip>
          )}
        </Box>

        {/* Описание */}
        <Card sx={{
          mt: 2, mb: 3,
          bgcolor: theme.palette.background.paper,
          border: `1px solid ${theme.palette.primary.main}33`,
          borderRadius: 3,
          boxShadow: theme.shadows[3]
        }}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="body1" sx={{ color: theme.palette.primary.main, mb: 1 }}>
              • Каждые 2 недели — новые уникальные пары
            </Typography>
            <Typography variant="body1" sx={{ color: theme.palette.primary.main, mb: 1 }}>
              • Напиши о себе — и участвуй автоматически
            </Typography>
            <Typography variant="body1" sx={{ color: theme.palette.primary.main }}>
              • Договаривайся в Zoom или офлайн
            </Typography>
          </CardContent>
        </Card>

        {error && (
            <Alert severity="error" sx={{ mt: 2 }} onClose={() => setError(null)}>
              {error}
            </Alert>
        )}
        {success && (
            <Alert severity="success" sx={{ mt: 2 }} onClose={() => setSuccess(null)}>
              {success}
            </Alert>
        )}

        {/* КАРТОЧКА ТЕКУЩЕЙ ПАРЫ */}
        {status.hasActivePair && status.partner && (
            <Card sx={{
              mt: 2, mb: 2,
              bgcolor: theme.palette.background.paper,
              border: `2px solid ${theme.palette.primary.main}`,
              borderRadius: 3,
              animation: 'pulseGlow 2s infinite ease-in-out',
              '@keyframes pulseGlow': {
                '0%, 100%': { boxShadow: `0 0 25px ${theme.palette.primary.main}80` },
                '50%': { boxShadow: `0 0 35px ${theme.palette.primary.main}B0` }
              }
            }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: theme.palette.primary.main }}>
                    🎯 ВАША ПАРА
                  </Typography>
                  <Chip
                      label={`${status.daysUntilNewPair} дн.`}
                      size="small"
                      sx={{
                        bgcolor: `${theme.palette.primary.main}22`,
                        color: theme.palette.primary.main,
                        fontWeight: 700,
                        border: `1px solid ${theme.palette.primary.main}`
                      }}
                  />
                </Box>

                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: theme.palette.primary.main, mb: 1 }}>
                    {status.partner.name}
                  </Typography>

                  {status.partner.telegramId ? (
                      <Button
                          variant="contained"
                          size="large"
                          onClick={() => handleUsernameClick(status.partner.username || status.partner.telegramId)}
                          sx={{
                            mt: 1.5,
                            bgcolor: theme.palette.primary.main,
                            fontWeight: 700,
                            borderRadius: 2,
                            '&:hover': {
                              bgcolor: theme.palette.secondary.main,
                              transform: 'translateY(-2px)'
                            }
                          }}
                      >
                        ✉️ Написать {status.partner.username ? `@${status.partner.username}` : status.partner.name}
                      </Button>
                  ) : (
                      <Typography variant="body2" sx={{ mt: 1, color: theme.palette.text.secondary }}>
                        👾 контакт недоступен 👾
                      </Typography>
                  )}

                  {status.partner.greeting && (
                      <Box sx={{
                        mt: 3,
                        p: 2.5,
                        bgcolor: `${theme.palette.primary.main}11`,
                        border: `1px solid ${theme.palette.primary.main}33`,
                        borderRadius: 2,
                        textAlign: 'left'
                      }}>
                        <Typography variant="body2" sx={{ color: theme.palette.primary.main, fontWeight: 600, mb: 1 }}>
                          📝 О собеседнике:
                        </Typography>
                        <Typography variant="body1" sx={{ color: theme.palette.text.secondary, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                          {status.partner.greeting}
                        </Typography>
                      </Box>
                  )}

                  {!status.partner.greeting && (
                      <Box sx={{
                        mt: 3,
                        p: 2,
                        bgcolor: `${theme.palette.warning.main}22`,
                        border: `1px dashed ${theme.palette.warning.main}33`,
                        borderRadius: 2,
                        textAlign: 'left'
                      }}>
                        <Typography variant="body2" sx={{ color: theme.palette.warning.main }}>
                          ℹ️ Собеседник ещё не написал о себе. Вы увидите его информацию, когда он обновит профиль.
                        </Typography>
                      </Box>
                  )}

                  {/* Блок для ввода телефона */}
                  <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                    <TextField
                        placeholder="Телефон (напр. +79000000000)"
                        size="small"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        sx={{ width: 240 }}
                    />
                    <Button
                        variant="contained"
                        size="small"
                        onClick={handleSharePhone}
                        disabled={phoneSending || !phone.trim()}
                        sx={{ bgcolor: theme.palette.primary.main }}
                    >
                      {phoneSending ? 'Отправка...' : 'Поделиться'}
                    </Button>
                  </Box>

                  {/* Показываем ссылку партнёра, если он поделился */}
                  {status.partnerSharedPhone && (
                      <Box sx={{ mt: 2, textAlign: 'center' }}>
                        <Button
                            variant="outlined"
                            onClick={() => {
                              const cleanPhone = status.partnerSharedPhone.replace(/\D/g, '');
                              window.open(`https://t.me/${cleanPhone}`, '_blank');
                            }}
                            sx={{ color: theme.palette.primary.main, borderColor: theme.palette.primary.main }}
                        >
                          Открыть Telegram: t.me/{status.partnerSharedPhone.replace(/\D/g, '')}
                        </Button>
                      </Box>
                  )}
                </Box>
              </CardContent>
            </Card>
        )}

        {/* КАРТОЧКА ПРИВЕТСТВИЯ */}
        <Card sx={{
          mt: 3,
          bgcolor: theme.palette.background.paper,
          border: `1px solid ${theme.palette.primary.main}33`,
          borderRadius: 3,
          boxShadow: theme.shadows[3]
        }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: theme.palette.primary.main }}>
                Ваше приветствие
              </Typography>
              {status.hasGreeting && (
                  <Chip
                      label={status.greetingIsLocked ? "🔒 Заморожено" : "✅ Готово"}
                      sx={{
                        bgcolor: status.greetingIsLocked ? `${theme.palette.warning.main}22` : `${theme.palette.primary.main}22`,
                        color: status.greetingIsLocked ? theme.palette.warning.main : theme.palette.primary.main,
                        border: `1px solid ${status.greetingIsLocked ? theme.palette.warning.main : theme.palette.primary.main}33`,
                        fontWeight: 600
                      }}
                      size="small"
                  />
              )}
            </Box>

            <Typography variant="body2" sx={{ color: theme.palette.text.secondary, mb: 2 }}>
              {status.greetingIsLocked
                  ? "Во время активной пары приветствие заморожено. Вы сможете изменить его в следующем раунде."
                  : "Расскажите о себе — это увидит ваш собеседник"
              }
            </Typography>

            <TextField
                fullWidth
                multiline
                rows={5}
                placeholder="Привет! Меня зовут... Я работаю в... Интересуюсь..."
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                variant="outlined"
                size="small"
                disabled={saving || status.greetingIsLocked}
                sx={{
                  mb: 2,
                  '& .MuiOutlinedInput-root': {
                    bgcolor: status.greetingIsLocked ? `${theme.palette.action.disabledBackground}` : `${theme.palette.background.default}DD`,
                    '& fieldset': {
                      borderColor: status.greetingIsLocked ? '#999' : theme.palette.primary.main,
                      borderWidth: 1.5
                    },
                  },
                  '& .MuiInputBase-input': {
                    color: theme.palette.primary.main,
                    cursor: status.greetingIsLocked ? 'not-allowed' : 'text'
                  }
                }}
                helperText={`${greeting.length}/500 символов`}
            />

            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <Button
                  variant="contained"
                  size="large"
                  onClick={handleSaveGreeting}
                  disabled={
                      saving ||
                      !greeting.trim() ||
                      greeting === status.greeting ||
                      status.greetingIsLocked
                  }
                  sx={{
                    minWidth: 220,
                    bgcolor: theme.palette.primary.main,
                    fontWeight: 700,
                    borderRadius: 2,
                    '&:hover': {
                      bgcolor: theme.palette.secondary.main,
                      transform: 'translateY(-3px)'
                    },
                    '&:disabled': { bgcolor: '#333', color: '#666' }
                  }}
              >
                {saving ? 'Сохранение...' : status.greetingIsLocked ? '🔒 Заморожено' : 'Сохранить'}
              </Button>
            </Box>

            {!status.hasGreeting && !status.greetingIsLocked && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  Напишите приветствие, чтобы участвовать в Random Coffee. Вы получите пару на следующем раунде.
                </Alert>
            )}

            {status.hasGreeting && !status.greetingIsLocked && !status.hasActivePair && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  ✅ Вы готовы! На следующем раунде получите новую пару.
                </Alert>
            )}

            {status.greetingIsLocked && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  🔒 Приветствие заморожено до {new Date(status.pairExpiresAt).toLocaleDateString('ru-RU')}. После этого сможете отредактировать.
                </Alert>
            )}
          </CardContent>
        </Card>

        {/* ИНФОРМАЦИЯ О РАУНДЕ */}
        {status.hasActivePair && (
            <Card sx={{
              mt: 2,
              bgcolor: `${theme.palette.primary.main}11`,
              border: `1px dashed ${theme.palette.primary.main}33`,
              borderRadius: 2
            }}>
              <CardContent sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: theme.palette.primary.main, fontWeight: 500 }}>
                  ⏰ Следующий раунд: {new Date(status.pairExpiresAt).toLocaleDateString('ru-RU')}
                </Typography>
              </CardContent>
            </Card>
        )}

        {/* Кнопка назад */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4, mb: 2 }}>
          <Button
              variant="outlined"
              onClick={() => window.history.back()}
              sx={{
                borderColor: theme.palette.primary.main,
                color: theme.palette.primary.main,
                fontWeight: 600,
                borderRadius: 2,
                '&:hover': {
                  bgcolor: `${theme.palette.primary.main}11`
                }
              }}
          >
            ← Назад
          </Button>
        </Box>

        <BottomBar />
      </Container>
  );
};

export default RandomCoffeePage;