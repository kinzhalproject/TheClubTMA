// src/pages/PaymentPage.jsx
import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Button,
  Divider,
  CircularProgress,
  Alert,
  Paper,
} from '@mui/material';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { apiService } from '../services/api';
import HeaderBar from '../components/HeaderBar';
import BottomBar from '../components/BottomBar';

const PaymentPage = () => {
  const { id: eventId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  // eslint-disable-next-line no-unused-vars
  const [checkingPayment, setCheckingPayment] = useState(false);
  // eslint-disable-next-line no-unused-vars
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const stateData = location.state || {};
  const [eventData, setEventData] = useState({
    eventId: stateData.eventId || eventId,
    eventTitle: stateData.eventTitle || '',
    price: stateData.price || 0,
    userId: stateData.userId || null,
    username: stateData.username || null,
    name: stateData.name || 'Пользователь',
  });

  useEffect(() => {
    if (!eventData.eventTitle || !eventData.price) {
      loadEventData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  const loadEventData = async () => {
    try {
      setLoading(true);
      const response = await apiService.getEventById(eventId);
      
      let event = null;
      if (response && typeof response === 'object' && response._id) {
        event = response;
      } else if (response?.data?._id) {
        event = response.data;
      } else if (response?.event?._id) {
        event = response.event;
      }

      if (event) {
        const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
        setEventData({
          eventId: event._id,
          eventTitle: event.title,
          price: event.price || 0,
          userId: tgUser?.id || null,
          username: tgUser?.username || null,
          name: tgUser?.first_name || 'Пользователь',
        });
      } else {
        throw new Error('Не удалось загрузить данные события');
      }
    } catch (err) {
      console.error('Ошибка загрузки события:', err);
      setError('Не удалось загрузить данные о мероприятии');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    try {
      setPaymentProcessing(true);
      setError('');

      if (!eventData.userId) {
        setError('Не удалось определить пользователя');
        return;
      }

      console.log('💳 PaymentPage: Создание платежа через Prodamus');

      const paymentResponse = await apiService.createProdamusPayment({
        eventId: eventData.eventId,
        userId: eventData.userId,
        username: eventData.username,
        name: eventData.name,
        amount: eventData.price,
        title: eventData.eventTitle,
      });

      if (paymentResponse.success && paymentResponse.paymentUrl) {
        console.log('✅ Получена ссылка на оплату:', paymentResponse.paymentUrl);
        
        // Открываем страницу оплаты Prodamus
        if (window.Telegram?.WebApp) {
          window.Telegram.WebApp.openLink(paymentResponse.paymentUrl);
        } else {
          window.location.href = paymentResponse.paymentUrl;
        }
      } else {
        throw new Error(paymentResponse.message || 'Не удалось создать платеж');
      }

    } catch (err) {
      console.error('❌ PaymentPage: Ошибка создания платежа:', err);
      setError(err.response?.data?.message || err.message || 'Ошибка при создании платежа');
    } finally {
      setPaymentProcessing(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ py: 2, pb: 8 }}>
        <HeaderBar title="ОПЛАТА" />
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', mt: 4 }}>
          <CircularProgress />
          <Typography sx={{ ml: 2 }}>Загрузка данных...</Typography>
        </Box>
        <BottomBar />
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 2, pb: 8 }}>
      <HeaderBar title="ОПЛАТА РЕГИСТРАЦИИ" />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Paper
        elevation={0}
        sx={{
          p: 3,
          borderRadius: 3,
          background: 'rgba(255,255,255,0.9)',
          boxShadow: '0 6px 30px rgba(255, 200, 120, 0.15)',
          mt: 2,
        }}
      >
        <Typography
          variant="h5"
          fontWeight={800}
          gutterBottom
          sx={{
            background: 'linear-gradient(135deg, #FF8C42 0%, #FFA07A 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {eventData.eventTitle || 'Мероприятие'}
        </Typography>

        <Divider sx={{ my: 2 }} />

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
          <Typography variant="body1" color="text.secondary">
            Стоимость регистрации:
          </Typography>
          <Typography variant="h6" fontWeight={700} sx={{ color: '#FF8C42' }}>
            {eventData.price} ₽
          </Typography>
        </Box>

        <Divider sx={{ my: 2 }} />

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6" fontWeight={700}>
            Итого к оплате:
          </Typography>
          <Typography
            variant="h5"
            fontWeight={800}
            sx={{
              background: 'linear-gradient(135deg, #FF8C42 0%, #FFA07A 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {eventData.price} ₽
          </Typography>
        </Box>
      </Paper>

      <Alert severity="info" icon="ℹ️" sx={{ mt: 3, borderRadius: 2 }}>
        <Typography variant="body2" fontWeight={600} gutterBottom>
          На следующей странице вы сможете:
        </Typography>
        <Typography variant="body2" component="div">
          • Указать ваш email и телефон
          <br />
          • Выбрать способ оплаты
        </Typography>
      </Alert>

      <Alert severity="success" icon="✅" sx={{ mt: 2, borderRadius: 2 }}>
        После успешной оплаты вы автоматически будете зарегистрированы на мероприятие
      </Alert>

      <Button
        variant="contained"
        fullWidth
        size="large"
        sx={{
          mt: 3,
          py: 1.8,
          borderRadius: 3,
          fontWeight: 700,
          fontSize: '1.1rem',
          background: 'linear-gradient(135deg, #FF8C42 0%, #FFA07A 100%)',
          boxShadow: '0 4px 14px rgba(255, 140, 66, 0.3)',
          '&:hover': {
            transform: 'scale(1.03)',
            boxShadow: '0 6px 22px rgba(255, 140, 66, 0.4)',
          },
          '&:disabled': {
            background: '#ccc',
            color: '#666',
          },
        }}
        onClick={handlePayment}
        disabled={paymentProcessing || !eventData.price}
      >
        {paymentProcessing ? (
          <>
            <CircularProgress size={20} sx={{ mr: 1 }} color="inherit" />
            Создание платежа...
          </>
        ) : (
          `💳 Перейти к оплате ${eventData.price} ₽`
        )}
      </Button>

      <Button
        variant="outlined"
        fullWidth
        size="large"
        onClick={() => navigate(`/event/${eventData.eventId}`)}
        sx={{
          mt: 2,
          py: 1.5,
          borderRadius: 3,
          borderColor: '#FF8C42',
          color: '#FF8C42',
          '&:hover': {
            borderColor: '#FFA07A',
            bgcolor: 'rgba(255, 140, 66, 0.05)',
          },
        }}
        disabled={paymentProcessing}
      >
        ← Отменить
      </Button>

      <Box
        sx={{
          mt: 3,
          p: 2,
          bgcolor: 'rgba(255, 140, 66, 0.05)',
          borderRadius: 2,
          border: '1px solid rgba(255, 140, 66, 0.2)',
        }}
      >
        <Typography variant="caption" color="text.secondary" align="center" display="block">
          🔒 Безопасная оплата через Prodamus
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          align="center"
          display="block"
          sx={{ mt: 0.5 }}
        >
          Ваши данные защищены по стандарту PCI DSS
        </Typography>
      </Box>

      <BottomBar />
    </Container>
  );
};

export default PaymentPage;