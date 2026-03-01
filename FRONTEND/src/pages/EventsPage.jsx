// src/pages/EventsPage.jsx
import React, { useEffect, useState, useContext } from 'react';
import {
  Container,
  Box,
  CircularProgress,
  Typography,
  TextField,
  IconButton,
  Button,
  Modal,
  Paper,
  Fade,
  Backdrop,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import TuneIcon from '@mui/icons-material/Tune';
import CloseIcon from '@mui/icons-material/Close';
import EventCard from '../components/EventCard';
import HeaderBar from '../components/HeaderBar';
import BottomBar from '../components/BottomBar';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { apiService } from '../services/api';
import { UserContext } from '../context/UserContext';
import { useLocation } from 'react-router-dom';

const EventsPage = () => {
  const { user } = useContext(UserContext);
  const location = useLocation();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('future');
  const [selectedDate, setSelectedDate] = useState(null);
  const [cityFilter, setCityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [uniqueCities, setUniqueCities] = useState([]);
  const [uniqueCategories, setUniqueCategories] = useState([]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      if (!user?.telegramId) throw new Error('Telegram ID не указан');
      const res = await apiService.getEvents(user.telegramId);
      const eventsData = res.data || [];
      setEvents(eventsData);
      setUniqueCities([...new Set(eventsData.map(e => e.location?.address).filter(Boolean))]);
      setUniqueCategories([...new Set(eventsData.map(e => e.category).filter(Boolean))]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.telegramId) fetchEvents();
    else setLoading(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (user?.telegramId && location.state?.refresh) {
      fetchEvents();
      window.history.replaceState({}, document.title);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, user?.telegramId]);

  const filteredEvents = events.filter(event => {
    const matchesSearch =
      event.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCity = !cityFilter || event.location?.address?.toLowerCase().includes(cityFilter.toLowerCase());
    const matchesCategory = !categoryFilter || event.category === categoryFilter;
    const matchesDate =
      !selectedDate || new Date(event.date).toDateString() === selectedDate.toDateString();
    const matchesType =
      (filterType === 'future' && new Date(event.date) > new Date()) ||
      (filterType === 'past' && new Date(event.date) <= new Date());
    return matchesSearch && matchesCity && matchesCategory && matchesDate && matchesType;
  });

  // Сортируем события: рекомендуемые в начале, остальные по дате
  const sortedEvents = [...filteredEvents].sort((a, b) => {
    if (a.isFeatured && !b.isFeatured) return -1;
    if (!a.isFeatured && b.isFeatured) return 1;
    return new Date(a.date) - new Date(b.date);
  });

  const handleResetFilters = () => {
    setCityFilter('');
    setCategoryFilter('');
    setSelectedDate(null);
  };

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', pb: 10 }}>
        <Container maxWidth="md" sx={{ py: 2 }}>
          <HeaderBar title="МЕРОПРИЯТИЯ" />
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', mt: 6 }}>
            <CircularProgress color="warning" />
            <Typography sx={{ ml: 2, color: '#B8956A' }}>Загрузка событий...</Typography>
          </Box>
        </Container>
        <BottomBar />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ minHeight: '100vh', pb: 10 }}>
        <Container maxWidth="md" sx={{ py: 2 }}>
          <HeaderBar title="МЕРОПРИЯТИЯ" />
          <Box sx={{ textAlign: 'center', mt: 6 }}>
            <Typography color="error" variant="h6" gutterBottom>
              Ошибка загрузки ⚠️
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              {error}
            </Typography>
            <Button
              variant="contained"
              sx={{
                background: 'linear-gradient(135deg, #FF8C42 0%, #FFA07A 100%)',
                color: '#fff',
                fontWeight: 600,
                borderRadius: 2,
                '&:hover': {
                  boxShadow: '0 4px 14px rgba(255, 140, 66, 0.3)',
                },
              }}
              onClick={fetchEvents}
            >
              🔄 Попробовать снова
            </Button>
          </Box>
        </Container>
        <BottomBar />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', pb: 10, background: '#080a0e' }}>
      <Container
        maxWidth="md"
        sx={{
          py: 2,
        }}
      >
        <HeaderBar title="МЕРОПРИЯТИЯ" />

          {/* Поиск и фильтры */}
          <Box sx={{ display: 'flex', gap: 1.2, mb: 3, alignItems: 'center' }}>
              <TextField
                  fullWidth
                  placeholder="Поиск по названию или описанию"
                  variant="outlined"
                  size="small"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  sx={{
                      '& .MuiOutlinedInput-root': {
                          height: '44px',
                          borderRadius: 3,
                          bgcolor: 'rgba(255,255,255,0.05)',
                          '& fieldset': { borderColor: 'rgba(255,255,255,0.15)', borderWidth: 1.5 },
                          '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                          '&.Mui-focused fieldset': { borderColor: '#fff' },
                      },
                      input: { color: '#f0ede8', fontWeight: 500 },
                  }}
                  InputProps={{
                      startAdornment: <SearchIcon sx={{ color: 'rgba(255,255,255,0.4)', mr: 1 }} />,
                  }}
              />
              <IconButton
                  onClick={() => setShowFilterModal(true)}
                  sx={{
                      width: 44,
                      height: 44,
                      border: `2px solid ${cityFilter || categoryFilter || selectedDate ? '#fff' : 'rgba(255,255,255,0.2)'}`,
                      borderRadius: 3,
                      color: 'rgba(255,255,255,0.7)',
                      bgcolor: (cityFilter || categoryFilter || selectedDate) ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)',
                      flexShrink: 0,
                      '&:hover': {
                          bgcolor: 'rgba(255,255,255,0.1)',
                      },
                  }}
              >
                  <TuneIcon />
              </IconButton>
          </Box>

        {/* Фильтры по дате - 2 кнопки на половину ширины */}
        <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          <Button
            variant={filterType === 'future' ? 'contained' : 'outlined'}
            size="small"
            sx={{
              flex: 1,
              minWidth: 'calc(50% - 4px)',
              borderRadius: 3,
              borderColor: 'rgba(255,255,255,0.15)',
              color: '#fff',
              background:
                filterType === 'future'
                  ? 'rgba(255,255,255,0.15)'
                  : 'rgba(255,255,255,0.04)',
              fontWeight: 600,
              '&:hover': {
                background: 'rgba(255,255,255,0.12)',
              },
            }}
            onClick={() => setFilterType('future')}
          >
            Предстоящие ✨
          </Button>

          <Button
            variant={filterType === 'past' ? 'contained' : 'outlined'}
            size="small"
            sx={{
              flex: 1,
              minWidth: 'calc(50% - 4px)',
              borderRadius: 3,
              borderColor: 'rgba(255,255,255,0.15)',
              color: '#fff',
              background:
                filterType === 'past'
                  ? 'rgba(255,255,255,0.15)'
                  : 'rgba(255,255,255,0.04)',
              fontWeight: 600,
              '&:hover': {
                background: 'rgba(255,255,255,0.12)',
              },
            }}
            onClick={() => setFilterType('past')}
          >
            Прошедшие 🕰️
          </Button>
        </Box>

        {/* Кнопка календаря */}
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <Button
            variant={selectedDate ? 'contained' : 'outlined'}
            size="small"
            onClick={() => setShowCalendarModal(true)}
            sx={{
              flex: 1,
              borderRadius: 3,
              borderColor: 'rgba(255,255,255,0.15)',
              background: selectedDate ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.04)',
              color: '#fff',
              fontWeight: 600,
            }}
          >
            📅 Календарь
          </Button>

          {selectedDate && (
            <Button
              variant="outlined"
              size="small"
              onClick={() => setSelectedDate(null)}
              sx={{
                borderRadius: 3,
                borderColor: 'rgba(255,255,255,0.2)',
                color: 'rgba(255,255,255,0.6)',
                fontWeight: 600,
              }}
            >
              Очистить ✖️
            </Button>
          )}
        </Box>

        {/* Список событий */}
        <Box sx={{ mt: 2 }}>
          {sortedEvents.length > 0 ? (
            sortedEvents.map((event) => <EventCard key={event._id} event={event} />)
          ) : (
            <Box sx={{ textAlign: 'center', mt: 6 }}>
              <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                😔 События не найдены
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.3)', mt: 1 }}>
                Попробуйте изменить фильтры или поиск
              </Typography>
            </Box>
          )}
        </Box>
      </Container>

      {/* ФильтрModal - в стиле ResidentsFilterPanel */}
      <Modal
        open={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        closeAfterTransition
        BackdropComponent={Backdrop}
        BackdropProps={{
          timeout: 500,
          sx: {
            backgroundColor: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(12px)',
          }
        }}
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-end',
        }}
      >
        <Fade in={showFilterModal} timeout={500}>
          <Paper
            sx={{
              width: '100%',
              maxWidth: '100vw',
              bgcolor: '#0f1117',
              color: '#f0ede8',
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 -12px 40px rgba(0,0,0,0.6)',
              p: 3.5,
              maxHeight: '70vh',
              overflowY: 'auto',
              '@keyframes slideUpDark': {
                from: { transform: 'translateY(100%)', opacity: 0 },
                to: { transform: 'translateY(0)', opacity: 1 }
              },
              animation: 'slideUpDark 0.4s ease-out',
            }}
          >
            {/* Заголовок */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5, zIndex: 1, position: 'relative' }}>
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 800, 
                  color: '#f0ede8',
                  letterSpacing: 1.2,
                }}
              >
                ФИЛЬТРЫ
              </Typography>
              <IconButton 
                onClick={() => setShowFilterModal(false)}
                sx={{ 
                  color: 'rgba(255,255,255,0.6)',
                  bgcolor: 'rgba(255,255,255,0.05)',
                  '&:hover': { 
                    bgcolor: 'rgba(255,255,255,0.1)',
                    transform: 'translateY(-1px)'
                  },
                  borderRadius: 2,
                  transition: 'all 0.3s ease'
                }}
              >
                <CloseIcon />
              </IconButton>
            </Box>

            <Divider sx={{ my: 2.5, borderColor: 'rgba(255,255,255,0.08)' }} />

            {/* Фильтры */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, zIndex: 1, position: 'relative' }}>
              {/* Город */}
              <FormControl fullWidth size="small">
                <InputLabel 
                  sx={{ 
                    color: 'rgba(255,255,255,0.5)', 
                    fontWeight: 600,
                    '&.Mui-focused': { color: '#fff' } 
                  }}
                >
                  Город
                </InputLabel>
                <Select
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  label="Город"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.05)',
                    borderRadius: 2,
                    '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' },
                    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.25)' },
                    '&.Mui-focused fieldset': { borderColor: '#fff' },
                    '& .MuiSelect-select': { color: '#f0ede8', fontWeight: 500 },
                    '& .MuiSvgIcon-root': { color: 'rgba(255,255,255,0.4)' }
                  }}
                >
                  <MenuItem value="">
                    <em>Все города ({uniqueCities.length})</em>
                  </MenuItem>
                  {uniqueCities.map(c => (
                    <MenuItem key={c} value={c}>{c}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* Категория */}
              <FormControl fullWidth size="small">
                <InputLabel 
                  sx={{ 
                    color: 'rgba(255,255,255,0.5)', 
                    fontWeight: 600,
                    '&.Mui-focused': { color: '#fff' } 
                  }}
                >
                  Категория
                </InputLabel>
                <Select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  label="Категория"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.05)',
                    borderRadius: 2,
                    '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' },
                    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.25)' },
                    '&.Mui-focused fieldset': { borderColor: '#fff' },
                    '& .MuiSelect-select': { color: '#f0ede8', fontWeight: 500 },
                    '& .MuiSvgIcon-root': { color: 'rgba(255,255,255,0.4)' }
                  }}
                >
                  <MenuItem value="">
                    <em>Все категории ({uniqueCategories.length})</em>
                  </MenuItem>
                  {uniqueCategories.map(cat => (
                    <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            <Divider sx={{ my: 3, borderColor: 'rgba(255,255,255,0.08)' }} />

            {/* Кнопки */}
            <Box sx={{ display: 'flex', gap: 2, zIndex: 1, position: 'relative' }}>
              <Button
                fullWidth
                variant="outlined"
                onClick={handleResetFilters}
                sx={{
                  borderColor: 'rgba(255,255,255,0.2)',
                  color: 'rgba(255,255,255,0.6)',
                  fontWeight: 700,
                  borderRadius: 3,
                  borderWidth: 1,
                  py: 1.5,
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.4)' },
                }}
              >
                Сбросить
              </Button>
              <Button
                fullWidth
                variant="contained"
                onClick={() => setShowFilterModal(false)}
                sx={{
                  bgcolor: '#fff',
                  color: '#080a0e',
                  fontWeight: 700,
                  borderRadius: 3,
                  py: 1.5,
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.85)' },
                }}
              >
                Применить
              </Button>
            </Box>
          </Paper>
        </Fade>
      </Modal>

      {/* Календарь Modal */}
      <Modal open={showCalendarModal} onClose={() => setShowCalendarModal(false)}>
        <Paper
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            p: 3,
            borderRadius: 3,
            bgcolor: '#0f1117',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#f0ede8' }}>
              📅 Выберите дату
            </Typography>
            <IconButton onClick={() => setShowCalendarModal(false)}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Calendar
            onChange={(date) => {
              setSelectedDate(date);
              setShowCalendarModal(false);
            }}
            value={selectedDate}
            locale="ru-RU"
          />
        </Paper>
      </Modal>

      <BottomBar />
    </Box>
  );
};

export default EventsPage;