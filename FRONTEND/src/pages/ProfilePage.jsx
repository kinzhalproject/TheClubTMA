// src/pages/ProfilePage.jsx
import React, { useEffect, useState } from 'react';
import {
  Container, Box, Chip, Typography, CircularProgress, Card, CardContent,
  List, ListItemButton, Avatar, Button, TextField, Grid,
  Alert, Dialog, DialogTitle, DialogContent, DialogActions, DialogContentText,
  Accordion, AccordionSummary, AccordionDetails, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, IconButton, Tooltip,
} from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import PersonIcon from '@mui/icons-material/Person';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import DeleteIcon from '@mui/icons-material/Delete';
import { apiService } from '../services/api';
import { useNavigate } from 'react-router-dom';

const ProfilePage = () => {
  const [profileData, setProfileData] = useState(null);
  const [user, setUser] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState(null);
  const [updateSuccess, setUpdateSuccess] = useState(null);

  const [createdEvents, setCreatedEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const [city, setCity] = useState('');
  const [sphere, setSphere] = useState('');

  const navigate = useNavigate();

  // === ВСПОМОГАТЕЛЬНАЯ ФУНКЦИЯ ДЛЯ ФОРМАТИРОВАНИЯ ДАТЫ ===
  const formatDate = (dateString) => {
    if (!dateString) return 'Дата не указана';
    try {
      const timestamp = typeof dateString === 'string' ? new Date(dateString).getTime() : dateString;
      const date = new Date(timestamp);

      if (isNaN(date.getTime())) return 'Дата не указана';

      return date.toLocaleString('ru-RU', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (err) {
      console.error('Date format error:', err);
      return 'Дата не указана';
    }
  };

  // === ЗАГРУЗКА ПРОФИЛЯ ===
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const tg = window.Telegram?.WebApp;
        const tgUser = tg?.initDataUnsafe?.user
          || { id: 999999999, first_name: 'Demo', username: 'demouser' };

        const userId = tgUser.id;
        await apiService.syncUser({
          userId,
          name: tgUser.first_name || 'Гость',
          username: tgUser.username
        });

        const profileResponseData = await apiService.getProfile(userId);
        if (!profileResponseData?.success) throw new Error('Сервер недоступен');

        const { user: userData, registrations: regsData } = profileResponseData;
        setUser(userData);
        setProfileData(profileResponseData);
        setRegistrations(regsData || []);
        setCity(userData.city || '');
        setSphere(userData.sphere || '');

        if (userData.role === 'editor' || userData.role === 'admin') {
          fetchCreatedEvents(userId);
        }
      } catch (err) {
        alert('Ошибка загрузки профиля');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // === ВСЕ СОБЫТИЯ (БЕЗ ФИЛЬТРАЦИИ) ===
  const fetchCreatedEvents = async (userId) => {
    setLoadingEvents(true);
    try {
      const allEventsResponse = await apiService.getEvents(userId);
      const allEventsData = allEventsResponse?.data || [];

      console.log('СЫРЫЕ ДАННЫЕ СОБЫТИЙ:', allEventsData);
      console.log('КОЛИЧЕСТВО СОБЫТИЙ:', allEventsData.length);

      setCreatedEvents(allEventsData);
    } catch (err) {
      console.error('ОШИБКА:', err);
      setDeleteError('Не удалось загрузить мероприятия');
    } finally {
      setLoadingEvents(false);
    }
  };

  const handleSaveProfile = async () => {
    setUpdating(true);
    setUpdateError(null);
    setUpdateSuccess(null);
    try {
      const response = await apiService.updateProfile({ userId: user.id, city, sphere });
      if (response.success) {
        setUser(prev => ({ ...prev, city, sphere }));
        setUpdateSuccess('Сохранено!');
        setTimeout(() => setUpdateSuccess(null), 2000);
      }
    } catch (err) {
      setUpdateError(`Ошибка: ${err.message}`);
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteClick = (eventId) => {
    setEventToDelete(eventId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!eventToDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiService.deleteEvent(eventToDelete, user.id);
      setCreatedEvents(prev => prev.filter(e => e._id !== eventToDelete));
      setDeleteDialogOpen(false);
      setEventToDelete(null);
    } catch (err) {
      let errorMessage = 'Неизвестная ошибка';
      if (err.response) {
        if (err.response.status === 403) errorMessage = 'Нет прав на удаление';
        else if (err.response.status === 404) errorMessage = 'Событие не найдено';
        else if (err.response.status === 400) errorMessage = err.response.data?.message || 'Некорректные данные';
        else errorMessage = `Ошибка сервера (${err.response.status})`;
      } else if (err.request) {
        errorMessage = 'Нет ответа от сервера';
      } else {
        errorMessage = err.message;
      }
      setDeleteError(errorMessage);
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setEventToDelete(null);
    setDeleteError(null);
  };

  if (loading) {
    return (
        <Box sx={{ minHeight: '100vh', backgroundColor: '#080a0e', pb: 10 }}>
          <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
            <CircularProgress size={60} thickness={4} sx={{ color: 'rgba(255,255,255,0.5)' }} />
            <Typography sx={{ mt: 2, fontWeight: 600, color: 'rgba(255,255,255,0.6)', fontSize: '1.1rem' }}>
              Загружаем профиль...
            </Typography>
          </Container>
        </Box>
    );
  }

  const userData = user || profileData?.user;
  if (!userData) {
    return (
        <Box sx={{ minHeight: '100vh', backgroundColor: '#080a0e', pb: 10 }}>
          <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
            <Typography variant="h6" color="error">Ошибка загрузки</Typography>
            <Button variant="outlined" sx={{ mt: 2, color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }} onClick={() => window.location.reload()}>
              Попробовать снова
            </Button>
          </Container>
        </Box>
    );
  }

  const isSubscriptionActive = userData.status_for_miniapp === 'active';

  return (
      <Box sx={{ minHeight: ['100vh', '-webkit-fill-available'], backgroundColor: '#080a0e', pb: 12 }}>
        <Container maxWidth="md" sx={{ py: 4, flex: 1 }}>

          {/* Заголовок */}
          <Typography variant="h4" sx={{ textAlign: 'center', mb: 4, fontWeight: 800, color: '#f0ede8', letterSpacing: 1 }}>
            Твой профиль
          </Typography>

          {/* Карточка профиля */}
          <Card sx={{ mb: 4, p: 3, bgcolor: '#0f1117', border: '1px solid rgba(255,255,255,0.08)', color: '#f0ede8' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 3 }}>
                <Avatar sx={{ width: 80, height: 80, bgcolor: 'rgba(255,255,255,0.08)', color: '#f0ede8', fontSize: '2.2rem', fontWeight: 700, border: '2px solid rgba(255,255,255,0.15)' }}>
                  {userData.name?.charAt(0).toUpperCase() || <PersonIcon />}
                </Avatar>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: '#f0ede8' }}>{userData.name}</Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)' }}>@{userData.username}</Typography>
                  {userData.email && <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)' }}>Email: {userData.email}</Typography>}
                  {userData.phone && <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)' }}>Телефон: {userData.phone}</Typography>}

                  <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Chip label={isSubscriptionActive ? 'Подписка активна' : 'Нет подписки'} color={isSubscriptionActive ? 'success' : 'error'} size="small" sx={{ fontWeight: 600 }} />
                    {(userData.role === 'editor' || userData.role === 'admin') && (
                        <Chip label={userData.role === 'editor' ? 'Редактор' : 'Админ'} sx={{ bgcolor: 'rgba(255,255,255,0.1)', color: '#f0ede8' }} size="small" />
                    )}
                  </Box>

                  {!isSubscriptionActive && (
                      <Button variant="outlined" size="small" sx={{ mt: 2, color: '#fff', borderColor: 'rgba(255,255,255,0.3)', '&:hover': { borderColor: '#fff' } }}
                        onClick={() => { const u='https://t.me/go_500club_bot?start=link_account'; window.Telegram?.WebApp?.openTelegramLink ? window.Telegram.WebApp.openTelegramLink(u) : window.open(u,'_blank'); }}>
                        Активировать подписку
                      </Button>
                  )}
                </Box>
              </Box>

              {/* Редактирование */}
              <Box sx={{ mt: 4 }}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, color: 'rgba(255,255,255,0.7)' }}>О тебе</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="Город" size="small" value={city} onChange={e => setCity(e.target.value)}
                      InputProps={{ style: { color: '#f0ede8' } }}
                      InputLabelProps={{ style: { color: 'rgba(255,255,255,0.4)' } }}
                      sx={{ '& .MuiOutlinedInput-root': { bgcolor: 'rgba(255,255,255,0.04)', '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' }, '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.3)' } } }} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="Сфера деятельности" size="small" value={sphere} onChange={e => setSphere(e.target.value)}
                      InputProps={{ style: { color: '#f0ede8' } }}
                      InputLabelProps={{ style: { color: 'rgba(255,255,255,0.4)' } }}
                      sx={{ '& .MuiOutlinedInput-root': { bgcolor: 'rgba(255,255,255,0.04)', '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' }, '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.3)' } } }} />
                  </Grid>
                </Grid>
                <Button variant="contained" sx={{ mt: 2, bgcolor: '#fff', color: '#080a0e', fontWeight: 700, '&:hover': { bgcolor: 'rgba(255,255,255,0.85)' } }} onClick={handleSaveProfile} disabled={updating}>
                  {updating ? 'Сохранение...' : 'Сохранить'}
                </Button>
                {updateError && <Alert severity="error" sx={{ mt: 1 }}>{updateError}</Alert>}
                {updateSuccess && <Alert severity="success" sx={{ mt: 1 }}>{updateSuccess}</Alert>}
              </Box>
            </CardContent>
          </Card>

          {/* Все мероприятия */}
          {(userData.role === 'editor' || userData.role === 'admin') && (
              <Accordion sx={{ mb: 3, bgcolor: '#0f1117', border: '1px solid rgba(255,255,255,0.08)' }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: 'rgba(255,255,255,0.5)' }} />}>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#f0ede8' }}>
                    Все мероприятия ({createdEvents.length})
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  {loadingEvents ? (
                      <Box sx={{ textAlign: 'center', py: 2 }}><CircularProgress size={24} sx={{ color: 'rgba(255,255,255,0.4)' }} /></Box>
                  ) : createdEvents.length > 0 ? (
                      <List>
                        {createdEvents.map(event => (
                            <Card key={event._id} sx={{ mb: 2, bgcolor: '#12121a', border: '1px solid rgba(255,255,255,0.08)' }}>
                              <CardContent>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                  <Box>
                                    <Typography variant="h6" sx={{ color: '#f0ede8' }}>{event.title}</Typography>
                                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)' }}>
                                      {new Date(event.date).toLocaleString('ru-RU')}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)' }}>
                                      {event.location?.name} {event.location?.address && `· ${event.location.address}`}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)' }}>
                                      Участников: {event.participants?.length || 0}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', mt: 1, display: 'block' }}>
                                      Автор: {event.createdByName || (event.createdByUsername ? `@${event.createdByUsername}` : `ID: ${event.createdBy}`)}
                                    </Typography>
                                  </Box>
                                  <Tooltip title="Удалить">
                                    <IconButton onClick={() => handleDeleteClick(event._id)} sx={{ color: '#DC2626' }}>
                                      <DeleteIcon />
                                    </IconButton>
                                  </Tooltip>
                                </Box>

                                {event.participants && event.participants.length > 0 && (
                                    <>
                                      <Typography variant="subtitle1" sx={{ mt: 2, mb: 1, color: 'rgba(255,255,255,0.6)' }}>Участники:</Typography>
                                      <TableContainer component={Paper} sx={{ bgcolor: '#0f1117', maxHeight: 200 }}>
                                        <Table stickyHeader size="small">
                                          <TableHead>
                                            <TableRow>
                                              <TableCell sx={{ color: 'rgba(255,255,255,0.5)', fontWeight: 600, bgcolor: '#0f1117' }}>Username</TableCell>
                                              <TableCell sx={{ color: 'rgba(255,255,255,0.5)', fontWeight: 600, bgcolor: '#0f1117' }}>Дата</TableCell>
                                            </TableRow>
                                          </TableHead>
                                          <TableBody>
                                            {event.participants.map((p, i) => (
                                                <TableRow key={i}>
                                                  <TableCell sx={{ color: 'rgba(255,255,255,0.4)', borderColor: 'rgba(255,255,255,0.05)' }}>{p.username ? `@${p.username}` : '-'}</TableCell>
                                                  <TableCell sx={{ color: 'rgba(255,255,255,0.4)', borderColor: 'rgba(255,255,255,0.05)' }}>
                                                    {formatDate(p.registeredAt)}
                                                  </TableCell>
                                                </TableRow>
                                            ))}
                                          </TableBody>
                                        </Table>
                                      </TableContainer>
                                    </>
                                )}
                              </CardContent>
                            </Card>
                        ))}
                      </List>
                  ) : (
                      <Typography color="#8D6E63" align="center" sx={{ py: 2 }}>
                        Нет доступных мероприятий.
                      </Typography>
                  )}
                </AccordionDetails>
              </Accordion>
          )}

          {/* Регистрации */}
          <Typography variant="h5" sx={{ mb: 2, fontWeight: 700, color: '#f0ede8' }}>
            Твои записи ({registrations.length})
          </Typography>

          {registrations.length > 0 ? (
              <List>
                {registrations.map((reg, i) => (
                    <ListItemButton key={reg.eventId} onClick={() => navigate(`/event/${reg.eventId}`)} sx={{ mb: 2, p: 0 }}>
                      <Card sx={{ width: '100%', bgcolor: '#12121a', border: '1px solid rgba(255,255,255,0.08)', transition: 'all 0.2s', '&:hover': { border: '1px solid rgba(255,255,255,0.2)', transform: 'translateY(-2px)' } }}>
                        <CardContent>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <EventIcon sx={{ color: 'rgba(255,255,255,0.4)' }} />
                            <Typography variant="h6" sx={{ color: '#f0ede8', fontWeight: 700 }}>{reg.eventTitle || reg.title}</Typography>
                          </Box>
                          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)' }}>
                            {new Date(reg.date).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </Typography>
                          {reg.status && <Typography variant="body2" sx={{ color: reg.status === 'confirmed' ? '#2ecc71' : 'rgba(255,255,255,0.4)', mt: 0.5 }}>{reg.status === 'confirmed' ? '✓ Подтверждено' : '⏳ Ожидание'}</Typography>}
                        </CardContent>
                      </Card>
                    </ListItemButton>
                ))}
              </List>
          ) : (
              <Box sx={{ textAlign: 'center', py: 4, bgcolor: '#0f1117', borderRadius: 3, border: '1px dashed rgba(255,255,255,0.1)' }}>
                <Typography sx={{ color: 'rgba(255,255,255,0.4)' }}>Ты ещё не записался никуда</Typography>
              </Box>
          )}

          <Box sx={{ textAlign: 'center', mt: 5, mb: 8 }}>
            <Button variant="outlined" size="large" onClick={() => navigate('/')}>К мероприятиям</Button>
          </Box>

          {/* Диалог удаления */}
          <Dialog open={deleteDialogOpen} onClose={handleDeleteCancel} PaperProps={{ sx: { bgcolor: '#0f1117', color: '#f0ede8', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4 } }}>
            <DialogTitle sx={{ color: '#f0ede8', fontWeight: 700 }}>Удалить мероприятие?</DialogTitle>
            <DialogContent>
              <DialogContentText sx={{ color: 'rgba(255,255,255,0.5)' }}>Это действие нельзя отменить.</DialogContentText>
              {deleteError && <Alert severity="error" sx={{ mt: 1 }}>{deleteError}</Alert>}
            </DialogContent>
            <DialogActions>
              <Button onClick={handleDeleteCancel} sx={{ color: '#8D6E63' }} disabled={deleting}>Отмена</Button>
              <Button onClick={handleDeleteConfirm} color="error" disabled={deleting}>{deleting ? 'Удаляем...' : 'Удалить'}</Button>
            </DialogActions>
          </Dialog>
        </Container>
      </Box>
  );
};

export default ProfilePage;