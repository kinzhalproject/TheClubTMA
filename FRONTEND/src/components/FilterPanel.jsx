// src/components/FilterPanel.jsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  Box,
  TextField,
  Button,
  Typography,
  List,
  ListItem,
  ListItemText,
  Divider,
  IconButton,
  Paper,
  Fade,
  Backdrop,
  Select,
  MenuItem,
  FormControl,
  InputLabel
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { api } from '../services/api'; // ← импортируем api

const FilterPanel = ({ open, onClose, onApplyFilters, events = [] }) => {
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [cities, setCities] = useState([]);
  const [categories, setCategories] = useState([]);

  // Извлекаем уникальные города и категории из событий
  useEffect(() => {
    if (open) {
      const uniqueCities = [...new Set(events.map(e => e.location?.address).filter(Boolean))];
      setCities(uniqueCities);

      // Загружаем категории с бэкенда
      const fetchCategories = async () => {
        try {
          const response = await api.get('/events/categories');
          setCategories(response.data);
        } catch (err) {
          console.error('Ошибка загрузки категорий:', err);
          // fallback на категории из событий
          const fallback = [...new Set(events.map(e => e.category).filter(Boolean))];
          setCategories(fallback);
        }
      };

      fetchCategories();
    }
  }, [open, events]);

  const handleApply = () => {
    onApplyFilters({ city, category });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      closeAfterTransition
      BackdropComponent={Backdrop}
      BackdropProps={{
        timeout: 500,
      }}
    >
      <Fade in={open}>
        <Paper
          sx={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            width: '100vw',
            maxWidth: '600px',
            mx: 'auto',
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            p: 2,
            maxHeight: '70vh',
            overflowY: 'auto',
            transform: 'translateY(0)',
            transition: 'transform 0.3s ease-in-out',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">Фильтры</Typography>
            <IconButton onClick={onClose}>
              <CloseIcon />
            </IconButton>
          </Box>

          <Divider sx={{ my: 1 }} />

          {/* Поле "Город участника" */}
          <FormControl fullWidth margin="normal" size="small">
           
            <Select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              label="Город участника"
            >
              <MenuItem value="">
                <em>Все города</em>
              </MenuItem>
              {cities.map(c => (
                <MenuItem key={c} value={c}>{c}</MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Поле "Категория" */}
          <FormControl fullWidth margin="normal" size="small">
            
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              label="Категория"
            >
               <MenuItem value="">
                <em>Все города</em>
              </MenuItem>
              {categories.map(cat => (
                <MenuItem key={cat} value={cat}>{cat}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <Button
            variant="contained"
            fullWidth
            sx={{ mt: 2 }}
            onClick={handleApply}
          >
            Применить
          </Button>
        </Paper>
      </Fade>
    </Modal>
  );
};

export default FilterPanel;