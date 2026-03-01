// src/pages/AdminRandomCoffeePage.jsx
import React, { useState, useContext, useEffect } from 'react';
import {
  Container,
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import { UserContext } from '../context/UserContext';
import { api } from '../services/api';
import HeaderBar from '../components/HeaderBar';
import BottomBar from '../components/BottomBar';

const AdminRandomCoffeePage = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useContext(UserContext);
  
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(null);
  const [pairs, setPairs] = useState([]);
  const [creating, setCreating] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [openConfirm, setOpenConfirm] = useState(false);
  const [openClearConfirm, setOpenClearConfirm] = useState(false);
  const [clearType, setClearType] = useState(null);

  // Проверяем права доступа
  const isEditor = user?.role === 'editor' || user?.role === 'admin';
  const hasAccess = isEditor;

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    if (!hasAccess) {
      setLoading(false);
      return;
    }

    loadData();
  }, [user, hasAccess]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [statusRes, pairsRes] = await Promise.all([
        api.get('/api/random-coffee/pairs-status'),
        api.get('/api/random-coffee/current-pairs')
      ]);

      setStatus(statusRes.data.status);
      setPairs(pairsRes.data.pairs || []);
    } catch (err) {
      console.error('Ошибка загрузки:', err);
      setError('Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePairs = async () => {
    try {
      setCreating(true);
      setError(null);
      setSuccess(null);

      const response = await api.post('/api/random-coffee/test-pairs');

      setOpenConfirm(false);
      
      if (response.data.allInPairs) {
        setError(`⚠️ ${response.data.message}`);
      } else if (response.data.pairsCreated === 0) {
        setError(`⚠️ ${response.data.message}`);
      } else {
        setSuccess(`✅ Пары созданы!\n\n📊 Результат:\n- Создано пар: ${response.data.pairsCreated}\n- Без пары: ${response.data.usersLeft}\n- Всего участников: ${response.data.totalUsers}`);
      }

      // Перезагружаем данные
      loadData();
    } catch (err) {
      console.error('Ошибка создания пар:', err);
      setError(`Ошибка: ${err.response?.data?.message || err.message}`);
    } finally {
      setCreating(false);
    }
  };

  const handleClearPairs = async (type) => {
    try {
      setClearing(true);
      setError(null);
      setSuccess(null);

      let endpoint = '';
      let message = '';

      if (type === 'pairs') {
        endpoint = '/api/random-coffee/clear-all-pairs';
        message = '🗑️ Очищены все пары';
      } else if (type === 'history') {
        endpoint = '/api/random-coffee/clear-history';
        message = '🗑️ Очищена история контактов';
      } else if (type === 'reset-with-greetings') {
        endpoint = '/api/random-coffee/reset-all';
        message = '🔄 Полный сброс (пары, история, приветствия)';
      } else if (type === 'reset') {
        endpoint = '/api/random-coffee/reset-without-greetings';
        message = '🔄 Пары и история очищены. Приветствия сохранены.';
      }

      const response = await api.post(endpoint);

      setOpenClearConfirm(false);
      setClearType(null);
      
      setSuccess(`${message}\n\nОбновлено пользователей: ${response.data.usersUpdated}`);

      // Перезагружаем данные
      setTimeout(() => loadData(), 500);
    } catch (err) {
      console.error('Ошибка очистки:', err);
      setError(`Ошибка: ${err.response?.data?.message || err.message}`);
    } finally {
      setClearing(false);
    }
  };

  // Не загружен пользователь
  if (!user || loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <HeaderBar title="Сlub 500⚡️" />
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
          <CircularProgress />
        </Box>
        <BottomBar />
      </Container>
    );
  }

  // Нет доступа
  if (!hasAccess) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <HeaderBar title="Сlub 500⚡️" />
        <Alert severity="error" sx={{ mt: 3, mb: 3 }}>
          ❌ Доступ запрещен. Админ-панель Random Coffee доступна только редакторам.
        </Alert>
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Button 
            variant="contained" 
            onClick={() => navigate('/random-coffee')}
          >
            ← Вернуться к Random Coffee
          </Button>
        </Box>
        <BottomBar />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
      <HeaderBar title="Сlub 500⚡️" />

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          🎯 Random Coffee - Админ-панель
        </Typography>
        <Button
          variant="outlined"
          onClick={() => navigate('/random-coffee')}
          sx={{ borderColor: theme.palette.primary.main, color: theme.palette.primary.main }}
        >
          ← Назад
        </Button>
      </Box>

      <Chip 
        label={`👤 Редактор: ${user?.name || 'Неизвестно'}`}
        sx={{ mb: 2, bgcolor: `${theme.palette.primary.main}22` }}
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {/* СТАТИСТИКА */}
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>📊 Статистика</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 3 }}>
        <Card>
          <CardContent sx={{ p: 2 }}>
            <Typography color="textSecondary" variant="body2" gutterBottom>
              Всего активных
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: theme.palette.primary.main }}>
              {status?.totalActive || 0}
            </Typography>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 2 }}>
            <Typography color="textSecondary" variant="body2" gutterBottom>
              С активной парой
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: theme.palette.success.main }}>
              {status?.withActivePairs || 0}
            </Typography>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 2 }}>
            <Typography color="textSecondary" variant="body2" gutterBottom>
              Без пары
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: theme.palette.warning.main }}>
              {status?.withoutActivePairs || 0}
            </Typography>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 2 }}>
            <Typography color="textSecondary" variant="body2" gutterBottom>
              С приветствием
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: theme.palette.info.main }}>
              {status?.withGreeting || 0}
            </Typography>
          </CardContent>
        </Card>
      </Box>

      {/* ИНФОРМАЦИЯ О РАУНДАХ */}
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>📅 Информация о раундах</Typography>
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 0.5 }}>
              Последний раунд:
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: 600 }}>
              {status?.lastRoundDate 
                ? new Date(status.lastRoundDate).toLocaleDateString('ru-RU', { 
                    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
                  })
                : '⏳ Раундов еще не было'
              }
            </Typography>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 0.5 }}>
              Следующий раунд:
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: 600, color: theme.palette.primary.main }}>
              {status?.nextRoundDate 
                ? new Date(status.nextRoundDate).toLocaleDateString('ru-RU', { 
                    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
                  })
                : 'Не определен'
              }
            </Typography>
            {status?.daysUntilNextRound && (
              <Chip 
                label={`⏰ ${status.daysUntilNextRound} дней осталось`}
                color="primary"
                variant="outlined"
                sx={{ mt: 1 }}
              />
            )}
          </Box>

          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              color="success"
              onClick={() => setOpenConfirm(true)}
              disabled={creating || clearing}
              size="large"
            >
              {creating ? <CircularProgress size={20} sx={{ mr: 1 }} /> : '▶️'}
              {creating ? 'Создание пар...' : 'Создать пары СЕЙЧАС'}
            </Button>
            
            <Button
              variant="outlined"
              onClick={loadData}
              disabled={creating || clearing}
              size="large"
            >
              🔄 Обновить данные
            </Button>
          </Box>

          <Alert severity="info" sx={{ mt: 2 }}>
            💡 <strong>Кнопка "Создать пары СЕЙЧАС"</strong> создаст новые уникальные пары для всех пользователей без активной пары. Каждый раунд - новые партнеры!
          </Alert>
        </CardContent>
      </Card>

      {/* ТАБЛИЦА ТЕКУЩИХ ПАР */}
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
        💑 Текущие пары ({pairs.length})
      </Typography>

      {pairs.length === 0 ? (
        <Alert severity="info">ℹ️ Активных пар нет</Alert>
      ) : (
        <TableContainer component={Paper} sx={{ mb: 3 }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: theme.palette.primary.main + '20' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Пользователь 1</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Пользователь 2</TableCell>
                <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Дней</TableCell>
                <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Дата</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pairs.map((pair, idx) => (
                <TableRow key={idx} sx={{ '&:hover': { bgcolor: theme.palette.action.hover } }}>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {pair.user1.name}
                      </Typography>
                      {pair.user1.username && (
                        <Typography variant="caption" color="textSecondary">
                          @{pair.user1.username}
                        </Typography>
                      )}
                      {pair.user1.hasGreeting && (
                        <Chip label="✍️" size="small" sx={{ mt: 0.5, mr: 0.5 }} />
                      )}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {pair.user2.name}
                      </Typography>
                      {pair.user2.username && (
                        <Typography variant="caption" color="textSecondary">
                          @{pair.user2.username}
                        </Typography>
                      )}
                      {pair.user2.hasGreeting && (
                        <Chip label="✍️" size="small" sx={{ mt: 0.5, mr: 0.5 }} />
                      )}
                    </Box>
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center' }}>
                    <Chip 
                      label={`${pair.daysLeft}д`}
                      color={pair.daysLeft > 7 ? 'success' : pair.daysLeft > 3 ? 'warning' : 'error'}
                      variant="filled"
                      size="small"
                    />
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center' }}>
                    <Typography variant="caption">
                      {new Date(pair.matchedAt).toLocaleDateString('ru-RU')}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* ОПЦИИ ОЧИСТКИ */}
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>🗑️ Управление данными</Typography>
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
            Опасные операции - используйте с осторожностью!
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 2 }}>
            <Button
              variant="outlined"
              color="error"
              fullWidth
              disabled={clearing || creating}
              onClick={() => {
                setClearType('pairs');
                setOpenClearConfirm(true);
              }}
            >
              🗑️ Очистить пары
            </Button>

            <Button
              variant="outlined"
              color="error"
              fullWidth
              disabled={clearing || creating}
              onClick={() => {
                setClearType('history');
                setOpenClearConfirm(true);
              }}
            >
              🗑️ Очистить историю
            </Button>

            <Button
              variant="outlined"
              color="warning"
              fullWidth
              disabled={clearing || creating}
              onClick={() => {
                setClearType('reset');
                setOpenClearConfirm(true);
              }}
            >
              🔄 Полный сброс (сохранить приветствия)
            </Button>

            <Button
              variant="outlined"
              color="error"
              fullWidth
              disabled={clearing || creating}
              onClick={() => {
                setClearType('reset-with-greetings');
                setOpenClearConfirm(true);
              }}
            >
              ⚠️ Полный сброс (включая приветствия)
            </Button>
          </Box>

          {clearing && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 2 }}>
              <CircularProgress size={20} />
              <Typography variant="body2" color="textSecondary">
                Обработка...
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* ДИАЛОГ ПОДТВЕРЖДЕНИЯ СОЗДАНИЯ ПАР */}
      <Dialog open={openConfirm} onClose={() => setOpenConfirm(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>⚠️ Создать пары прямо сейчас?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mt: 2 }}>
            Это создаст новые пары для всех активных пользователей без активной пары.
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 1.5 }}>
            ✅ Пользователи получат партнеров, с которыми они еще не встречались.
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            📝 Текущие приветствия будут заморожены на 2 недели.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenConfirm(false)}>
            Отмена
          </Button>
          <Button 
            onClick={handleCreatePairs} 
            variant="contained" 
            color="success"
            autoFocus
            disabled={creating}
          >
            {creating ? 'Создание...' : 'Создать пары'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ДИАЛОГ ОЧИСТКИ */}
      <Dialog open={openClearConfirm} onClose={() => setOpenClearConfirm(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          ⚠️ Подтверждение действия
        </DialogTitle>
        <DialogContent>
          {clearType === 'pairs' && (
            <>
              <Typography variant="body2" sx={{ mt: 2, fontWeight: 600, color: theme.palette.error.main }}>
                🗑️ Очистить все пары?
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                Удалятся все текущие пары Random Coffee. Пользователи больше не будут видеть своих партнеров.
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                ✅ История контактов <strong>останется</strong> - следующий раунд создаст разные пары.
              </Typography>
            </>
          )}

          {clearType === 'history' && (
            <>
              <Typography variant="body2" sx={{ mt: 2, fontWeight: 600, color: theme.palette.error.main }}>
                🗑️ Очистить историю контактов?
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                Удалится информация о всех предыдущих паринге. Пользователи могут встретиться с одним и тем же партнером несколько раз.
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                ✅ Текущие пары <strong>останутся</strong> активными.
              </Typography>
            </>
          )}

          {clearType === 'reset' && (
            <>
              <Typography variant="body2" sx={{ mt: 2, fontWeight: 600, color: theme.palette.warning.main }}>
                🔄 Полный сброс (приветствия остаются)?
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                Удалятся все пары и история контактов. Пользователи готовы к новому раунду.
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                ✅ Приветствия <strong>останутся</strong> - пользователи смогут увидеть друг друга в следующем раунде.
              </Typography>
            </>
          )}

          {clearType === 'reset-with-greetings' && (
            <>
              <Typography variant="body2" sx={{ mt: 2, fontWeight: 600, color: theme.palette.error.main }}>
                ⚠️ ПОЛНЫЙ СБРОС (включая приветствия)?
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                Это операция удалит <strong>всё</strong>:
              </Typography>
              <ul style={{ marginTop: 8, paddingLeft: 20, color: theme.palette.error.main }}>
                <li>Все пары</li>
                <li>Историю контактов</li>
                <li>Приветствия пользователей</li>
              </ul>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                ❌ Пользователи должны будут заново написать о себе.
              </Typography>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button 
            onClick={() => { 
              setOpenClearConfirm(false); 
              setClearType(null); 
            }}
          >
            Отмена
          </Button>
          <Button 
            onClick={() => handleClearPairs(clearType)} 
            variant="contained" 
            color="error"
            autoFocus
            disabled={clearing}
          >
            {clearing ? 'Удаление...' : 'Подтвердить'}
          </Button>
        </DialogActions>
      </Dialog>

      <BottomBar />
    </Container>
  );
};

export default AdminRandomCoffeePage;