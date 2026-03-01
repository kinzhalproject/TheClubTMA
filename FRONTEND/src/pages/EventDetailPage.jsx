import React, { useEffect, useState, useContext } from 'react';
import {
  Container,
  Typography,
  Box,
  Button,
  CardMedia,
  Divider,
  Alert,
  CircularProgress,
  Chip,
  Paper,
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import { UserContext } from '../context/UserContext';
import HeaderBar from '../components/HeaderBar';
import BottomBar from '../components/BottomBar';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';

dayjs.locale('ru');

const EventDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: contextUser } = useContext(UserContext);
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  const API_BASE_URL_RAW = process.env.REACT_APP_API_BASE_URL || 'http://193.42.124.102:5000';
  const API_BASE_URL = (() => {
    try {
      const u = new URL(API_BASE_URL_RAW);
      if (u.protocol !== window.location.protocol) {
        u.protocol = window.location.protocol;
      }
      return u.toString().replace(/\/$/, '');
    } catch {
      return `${window.location.protocol}//${API_BASE_URL_RAW.replace(/\/$/, '')}`;
    }
  })();

  const getImageUrl = (imagePath) => {
    if (!imagePath) return '';
    if (imagePath.startsWith('http') || imagePath.startsWith('//')) return imagePath;
    if (imagePath.startsWith('/')) return `${API_BASE_URL}${imagePath}`;
    return `${API_BASE_URL}/${imagePath}`;
  };

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const response = await apiService.getEventById(id, contextUser?.telegramId);
        let eventData = null;

        if (response?._id) eventData = response;
        else if (response?.success && response.data?._id) eventData = response.data;
        else if (response?.success && response.event?._id) eventData = response.event;
        else if (response && typeof response === 'object' && !response.success) eventData = response;

        if (!eventData) throw new Error('Некорректный ответ сервера');

        setEvent(eventData);

        const uid = contextUser?.telegramId || '999999999';
        if (uid && eventData.participants) {
          const registered = eventData.participants.some(
              (p) => String(p.userId) === String(uid)
          );
          setIsRegistered(registered);
        }
      } catch (err) {
        console.error('Ошибка загрузки события:', err);
        navigate('/');
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id, navigate, contextUser?.telegramId]);

  const handleRegister = async () => {
    try {
      setRegistering(true);
      const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
      const userId = tgUser?.id || contextUser?.telegramId;
      const username = tgUser?.username || contextUser?.username;
      const name = tgUser?.first_name || contextUser?.name || 'Пользователь';

      if (!userId) {
        alert('Не удалось определить пользователя.');
        setRegistering(false);
        return;
      }

      const eventPrice = event?.price || 0;

      if (eventPrice === 0) {
        console.log('✅ Бесплатное мероприятие, регистрация без оплаты');
        await apiService.registerForEvent(id, userId, name, username);
        alert('Вы успешно зарегистрировались на событие!');
        setIsRegistered(true);
        navigate('/', { state: { refresh: true } });
      } else {
        console.log('💳 Платное мероприятие, переход к оплате. Цена:', eventPrice);
        navigate(`/event/${id}/pay`, {
          state: {
            eventId: id,
            eventTitle: event.title,
            price: eventPrice,
            userId,
            username,
            name,
          }
        });
      }
    } catch (err) {
      console.error('❌ Ошибка регистрации:', err);
      alert('Ошибка регистрации');
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
        <Box sx={{ minHeight: '100vh', backgroundColor: '#080a0e' }}>
          <Container maxWidth="sm" sx={{ py: 2, pb: 8, textAlign: 'center' }}>
            <HeaderBar title="МЕРОПРИЯТИЯ" />
            <Box sx={{ mt: 8 }}>
              <CircularProgress size={48} sx={{ color: 'rgba(255,255,255,0.4)' }} />
              <Typography sx={{ mt: 2, color: 'rgba(255,255,255,0.5)' }}>Загрузка события...</Typography>
            </Box>
            <BottomBar />
          </Container>
        </Box>
    );
  }

  if (!event) {
    return (
        <Box sx={{ minHeight: '100vh', backgroundColor: '#080a0e' }}>
          <Container maxWidth="sm" sx={{ py: 2, pb: 8 }}>
            <HeaderBar title="МЕРОПРИЯТИЯ" />
            <Alert severity="error" sx={{ mt: 2 }}>Событие не найдено</Alert>
            <Button onClick={() => navigate('/')} variant="outlined" fullWidth
              sx={{ mt: 2, py: 1.2, color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}>
              Назад к событиям
            </Button>
            <BottomBar />
          </Container>
        </Box>
    );
  }

  const imageUrl = getImageUrl(event.image);
  const participantCount = event.participants?.length || 0;
  const eventPrice = event.price || 0;
  const isFree = eventPrice === 0;

  return (
      <Box sx={{ minHeight: '100vh', backgroundColor: '#080a0e', pb: 12 }}>
        <Container maxWidth="sm" sx={{ py: 2, pb: 12, minHeight: '100vh' }}>
          <HeaderBar title="МЕРОПРИЯТИЯ" />

          <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: 3,
                bgcolor: '#0f1117',
                border: '1px solid rgba(255,255,255,0.08)',
                overflow: 'hidden',
              }}
          >
            {/* Изображение */}
            {imageUrl && (
                <CardMedia
                    component="img"
                    height="240"
                    image={imageUrl}
                    alt={event.title}
                    sx={{
                      borderRadius: 3,
                      mb: 2,
                      boxShadow: '0 4px 18px rgba(255, 140, 66, 0.2)',
                      width: '100%',
                      objectFit: 'cover',
                    }}
                />
            )}

            {/* Заголовок */}
            <Typography variant="h5" sx={{ fontWeight: 800, mb: 1, color: '#f0ede8', wordBreak: 'break-word' }}>
              {event.title || 'Без названия'}
            </Typography>

            <Typography variant="body2" sx={{ mb: 1, color: 'rgba(255,255,255,0.55)', wordBreak: 'break-word' }}>
              📅 {event.date ? dayjs(event.date).format('DD MMMM, dd, HH:mm') : 'Дата не указана'}
            </Typography>
            <Typography variant="body2" sx={{ mb: 2, color: 'rgba(255,255,255,0.55)', wordBreak: 'break-word' }}>
              📍 {event.location?.name ? `${event.location.name} — ` : ''}{event.location?.address || 'Адрес не указан'}
            </Typography>

            {/* Теги */}
            <Box sx={{ mb: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {event.category && (
                  <Chip
                      label={event.category}
                      color="primary"
                      variant="outlined"
                      size="small"
                      sx={{ fontWeight: 500 }}
                  />
              )}
              <Chip
                  label={`👥 ${participantCount} участников`}
                  color="secondary"
                  variant="outlined"
                  size="small"
                  sx={{ fontWeight: 500 }}
              />
              {isFree ? (
                  <Chip
                      label="🎁 Бесплатно"
                      color="success"
                      variant="outlined"
                      size="small"
                      sx={{ fontWeight: 600 }}
                  />
              ) : (
                  <Chip
                      label={`💳 ${eventPrice} ₽`}
                      color="warning"
                      variant="filled"
                      size="small"
                      sx={{ fontWeight: 600 }}
                  />
              )}
            </Box>

            <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.08)' }} />

            {/* Описание */}
            <Typography variant="body1" sx={{ mb: 3, lineHeight: 1.7, color: 'rgba(255,255,255,0.75)', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
              {event.description || 'Описание отсутствует'}
            </Typography>

            {/* Спикеры */}
            {event.speakers && event.speakers.length > 0 && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" fontWeight={700} sx={{ mb: 1, color: '#f0ede8' }}>🎤 Спикеры</Typography>
                  {event.speakers.map((s, i) => (
                      <Box key={i} sx={{ mb: 1.2, pb: 1, borderBottom: i < event.speakers.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none' }}>
                        <Typography variant="body2" fontWeight={700} sx={{ color: '#f0ede8' }}>{s.name}</Typography>
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.45)' }}>{s.role}</Typography>
                      </Box>
                  ))}
                </Box>
            )}

            {/* Кнопка регистрации */}
            <Button variant="contained" fullWidth size="large"
                sx={{ mt: 3, py: 1.5, borderRadius: 3, fontWeight: 700,
                  bgcolor: isRegistered ? 'rgba(46,204,113,0.15)' : '#fff',
                  color: isRegistered ? '#2ecc71' : '#080a0e',
                  border: isRegistered ? '1px solid rgba(46,204,113,0.4)' : 'none',
                  '&:hover': { bgcolor: isRegistered ? 'rgba(46,204,113,0.2)' : 'rgba(255,255,255,0.88)' },
                  '&.Mui-disabled': { bgcolor: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.3)' },
                }}
                onClick={handleRegister}
                disabled={registering || isRegistered}
            >
              {registering ? '⏳ Обработка...' : isRegistered ? '✓ Вы уже зарегистрированы' : isFree ? 'Подтвердить участие' : `Оплатить ${eventPrice} ₽ и зарегистрироваться`}
            </Button>

            <Button variant="outlined" fullWidth size="large" onClick={() => navigate('/')}
                sx={{ mt: 2, py: 1.4, mb: 10, borderRadius: 3, color: 'rgba(255,255,255,0.5)', borderColor: 'rgba(255,255,255,0.15)', '&:hover': { borderColor: 'rgba(255,255,255,0.4)' } }}
            >
              ← Назад
            </Button>
          </Paper>

          <BottomBar />
        </Container>
      </Box>
  );
};

export default EventDetailPage;