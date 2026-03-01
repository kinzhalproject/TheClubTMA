// src/components/HeaderSection.jsx
import React, { useState } from 'react';
import { Box, Typography, TextField, IconButton, Button, Divider, Chip } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import TuneIcon from '@mui/icons-material/Tune';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import CloseIcon from '@mui/icons-material/Close';
import FilterPanel from './FilterPanel';
import CalendarComponent from './Calendar';

const HeaderSection = ({ 
  searchQuery, 
  onSearch, 
  filterType, 
  onFilterChange, 
  selectedDate,    
  onDateChange,    
  showCalendar,          
  onToggleCalendar,      
  onResetFilters,
  onFiltersApply,
  cityFilter,
  categoryFilter,
  onResetPanelFilters,
  events // ← добавь это (если передаёшь из EventsPage)
}) => {
  const [showFilters, setShowFilters] = useState(false);

  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        МЕРОПРИЯТИЯ
      </Typography>

      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <TextField
          fullWidth
          placeholder="Поиск"
          variant="outlined"
          size="small"
          value={searchQuery}
          onChange={(e) => onSearch(e.target.value)}
          InputProps={{
            startAdornment: <SearchIcon fontSize="small" />,
          }}
        />
        <IconButton onClick={() => setShowFilters(true)}>
          <TuneIcon />
        </IconButton>
        {(searchQuery || filterType !== 'all' || selectedDate || cityFilter || categoryFilter) && (
          <IconButton onClick={onResetFilters}>
            <CloseIcon />
          </IconButton>
        )}
      </Box>

      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <Button 
          variant={filterType === 'future' ? 'contained' : 'outlined'} 
          color="primary" 
          fullWidth
          onClick={() => onFilterChange('future')}
        >
          Будущие
        </Button>
        <Button 
          variant={filterType === 'past' ? 'contained' : 'outlined'} 
          fullWidth
          onClick={() => onFilterChange('past')}
        >
          Прошедшие
        </Button>
      </Box>

      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <Button
          variant="contained"
          fullWidth
          startIcon={<CalendarMonthIcon />}
          onClick={onToggleCalendar}
        >
          {showCalendar ? 'Вернуться к списку' : 'Открыть календарь'}
        </Button>
      </Box>

      {selectedDate && (
        <Chip
          label={`Дата: ${selectedDate.toLocaleDateString('ru-RU')}`}
          onDelete={() => onDateChange(null)}
          variant="outlined"
          sx={{ mb: 2 }}
        />
      )}

      {categoryFilter && (
        <Chip
          label={`Категория: ${categoryFilter}`}
          onDelete={onResetPanelFilters}
          variant="outlined"
          sx={{ mb: 1 }}
        />
      )}

      {cityFilter && (
        <Chip
          label={`Город: ${cityFilter}`}
          onDelete={onResetPanelFilters}
          variant="outlined"
          sx={{ mb: 2 }}
        />
      )}

      <Divider sx={{ my: 2 }} />

      <FilterPanel
        open={showFilters}
        onClose={() => setShowFilters(false)}
        onApplyFilters={onFiltersApply}
        events={events} // ← теперь правильно
      />

      {showCalendar && (
        <Box sx={{ 
            mt: 2, 
            p: 2, 
            bgcolor: 'background.paper', 
            borderRadius: 2, 
            border: '1px solid #ddd',
            display: 'flex',
            justifyContent: 'center'
        }}>
          <CalendarComponent
            selectedDate={selectedDate}
            onDateChange={(date) => {
                onDateChange(date);
                onToggleCalendar();
            }}
          />
        </Box>
      )}
    </Box>
  );
};

export default HeaderSection;