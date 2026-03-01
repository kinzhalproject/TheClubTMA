// src/pages/ResidentsPage.jsx
import React, { useState, useEffect } from 'react';
import {
  Container, Box, Typography, TextField, IconButton,
  Card, CardContent, CircularProgress, Button, Avatar
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import TuneIcon from '@mui/icons-material/Tune';
import { apiService } from '../services/api';
import HeaderBar from '../components/HeaderBar';
import BottomBar from '../components/BottomBar';
import ResidentsFilterPanel from '../components/ResidentsFilterPanel';

const ResidentsPage = () => {
  const [residents, setResidents] = useState([]);
  const [filteredResidents, setFilteredResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [cityFilter, setCityFilter] = useState('');
  const [sphereFilter, setSphereFilter] = useState('');
  const [uniqueCities, setUniqueCities] = useState([]);
  const [uniqueSpheres, setUniqueSpheres] = useState([]);

  useEffect(() => {
    const fetchResidents = async () => {
      try {
        setLoading(true);
        const response = await apiService.getResidents();
        let rawData = response.residents || response.data || response;
        if (Array.isArray(response)) rawData = response;
        if (!Array.isArray(rawData)) rawData = [];

        const nonEditorResidents = rawData.filter(r => r.role !== 'editor' && r.role !== 'admin');

        const cities = [...new Set(nonEditorResidents.map(r => r.city).filter(Boolean))].sort();
        const spheres = [...new Set(nonEditorResidents.map(r => r.sphere).filter(Boolean))].sort();

        setResidents(nonEditorResidents);
        setFilteredResidents(nonEditorResidents);
        setUniqueCities(cities);
        setUniqueSpheres(spheres);
      } catch {
        setResidents([]);
        setFilteredResidents([]);
        setUniqueCities([]);
        setUniqueSpheres([]);
      } finally {
        setLoading(false);
      }
    };

    fetchResidents();
  }, []);

  useEffect(() => {
    let result = residents;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(r =>
        r.name?.toLowerCase().includes(query) ||
        r.city?.toLowerCase().includes(query)
      );
    }

    if (cityFilter) result = result.filter(r => r.city === cityFilter);
    if (sphereFilter) result = result.filter(r => r.sphere === sphereFilter);

    setFilteredResidents(result);
  }, [searchQuery, cityFilter, sphereFilter, residents]);

  const handleApplyFilters = (filters) => {
    setCityFilter(filters.city || '');
    setSphereFilter(filters.sphere || '');
    setShowFilters(false);
  };

  const handleResetFilters = () => {
    setCityFilter('');
    setSphereFilter('');
    setSearchQuery('');
  };

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center', minHeight: '100vh', backgroundColor: '#080a0e' }}>
        <HeaderBar title="Club 500" />
        <CircularProgress size={56} thickness={4.5} sx={{ color: 'rgba(255,255,255,0.4)' }} />
        <Typography sx={{ mt: 2, fontWeight: 600, color: 'rgba(255,255,255,0.5)', fontSize: '1.1rem' }}>
          Загружаем резидентов...
        </Typography>
        <BottomBar />
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 4, pb: 10, minHeight: '100vh', backgroundColor: '#080a0e' }}>
      <HeaderBar title="Club 500" />

      {/* Заголовок */}
      <Typography variant="h4" sx={{ textAlign: 'center', mb: 4, fontWeight: 800, color: '#f0ede8', letterSpacing: 1 }}>
        УЧАСТНИКИ СООБЩЕСТВА
      </Typography>

      {/* Поиск + фильтры */}
      <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
        <TextField
          fullWidth
          placeholder="Поиск по имени или городу"
          variant="outlined"
          size="small"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          sx={{
            '& .MuiOutlinedInput-root': {
              height: '44px',
              borderRadius: 3,
              bgcolor: 'rgba(255,255,255,0.05)',
              '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' },
              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
              '&.Mui-focused fieldset': { borderColor: '#fff' },
            },
            input: { color: '#f0ede8', fontWeight: 500 },
          }}
          InputProps={{
            startAdornment: <SearchIcon sx={{ color: 'rgba(255,255,255,0.3)', mr: 1 }} />,
          }}
        />
        <IconButton
          onClick={() => setShowFilters(true)}
          sx={{
            width: 48, height: 44,
            border: `1px solid ${cityFilter || sphereFilter ? '#fff' : 'rgba(255,255,255,0.2)'}`,
            borderRadius: 3,
            color: 'rgba(255,255,255,0.6)',
            bgcolor: (cityFilter || sphereFilter) ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.04)',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
          }}
        >
          <TuneIcon />
        </IconButton>
      </Box>

      {/* Активные фильтры */}
      {(cityFilter || sphereFilter) && (
        <Box sx={{ mb: 3, p: 2, bgcolor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 500 }}>
            {cityFilter && <span>Город: <strong>{cityFilter}</strong></span>}
            {cityFilter && sphereFilter && <span style={{ margin: '0 8px' }}>·</span>}
            {sphereFilter && <span>Сфера: <strong>{sphereFilter}</strong></span>}
          </Typography>
          <Button size="small" onClick={handleResetFilters} sx={{ color: 'rgba(255,255,255,0.5)', fontWeight: 600, textTransform: 'none' }}>Очистить</Button>
        </Box>
      )}

      {/* Счётчик */}
      {filteredResidents.length > 0 && (
        <Typography variant="body2" sx={{ mb: 2, color: 'rgba(255,255,255,0.4)', textAlign: 'center' }}>
          Найдено: <strong style={{ color: '#f0ede8' }}>{filteredResidents.length}</strong> резидент{filteredResidents.length % 10 === 1 && filteredResidents.length % 100 !== 11 ? '' : 'ов'}
        </Typography>
      )}

      {/* Список резидентов */}
      <Box>
        {filteredResidents.length > 0 ? (
          filteredResidents.map((resident) => (
            <Card
              key={resident._id}
              sx={{
                mb: 2,
                bgcolor: '#12121a',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 3,
                transition: 'all 0.2s ease',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  border: '1px solid rgba(255,255,255,0.18)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
                  {resident.photo ? (
                    <Avatar src={resident.photo} alt={resident.name} sx={{ width: 56, height: 56, border: '1px solid rgba(255,255,255,0.15)' }} />
                  ) : (
                    <Avatar sx={{ width: 56, height: 56, bgcolor: 'rgba(255,255,255,0.07)', color: '#f0ede8', fontSize: '1.5rem', fontWeight: 700, border: '1px solid rgba(255,255,255,0.12)' }}>
                      {resident.name?.charAt(0).toUpperCase() || '?'}
                    </Avatar>
                  )}
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#f0ede8', mb: 0.2, fontSize: '1rem' }}>
                      {resident.name || 'Без имени'}
                    </Typography>
                    {resident.username && (
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.35)', mb: 0.3, fontSize: '0.8rem' }}>
                        @{resident.username}
                      </Typography>
                    )}
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.85rem' }}>
                      {resident.city || 'Город не указан'}{resident.sphere ? ` · ${resident.sphere}` : ''}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          ))
        ) : (
          <Box sx={{ textAlign: 'center', mt: 6, p: 4, bgcolor: '#0f1117', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: 3 }}>
            <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.4)', fontWeight: 600 }}>
              {residents.length === 0 ? 'Резиденты не найдены' : 'По вашим фильтрам ничего не найдено'}
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.25)', mt: 1 }}>
              Попробуйте изменить поиск или сбросить фильтры
            </Typography>
          </Box>
        )}
      </Box>

      <ResidentsFilterPanel
        open={showFilters}
        onClose={() => setShowFilters(false)}
        onApplyFilters={handleApplyFilters}
        uniqueCities={uniqueCities}
        uniqueSpheres={uniqueSpheres}
      />

      <BottomBar />
    </Container>
  );
};

export default ResidentsPage;