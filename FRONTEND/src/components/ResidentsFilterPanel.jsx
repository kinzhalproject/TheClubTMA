// src/components/ResidentsFilterPanel.jsx
import React, { useState, useEffect } from 'react';
import {
  Modal, Box, Button, Typography, Divider, IconButton,
  Paper, Fade, Backdrop, Select, MenuItem, FormControl, InputLabel
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

const ResidentsFilterPanel = ({ 
  open, 
  onClose, 
  onApplyFilters, 
  uniqueCities = [], 
  uniqueSpheres = [] 
}) => {
  const [city, setCity] = useState('');
  const [sphere, setSphere] = useState('');

  const handleApply = () => {
    onApplyFilters({ city, sphere });
    onClose();
  };

  const handleReset = () => {
    setCity('');
    setSphere('');
  };

  useEffect(() => {
    if (!open) {
      setCity('');
      setSphere('');
    }
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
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
      <Fade in={open} timeout={500}>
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
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#f0ede8', letterSpacing: 1.2 }}>
              ФИЛЬТРЫ
            </Typography>
            <IconButton
              onClick={onClose}
              sx={{
                color: 'rgba(255,255,255,0.6)',
                bgcolor: 'rgba(255,255,255,0.05)',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', transform: 'translateY(-1px)' },
                borderRadius: 2,
                transition: 'all 0.2s ease'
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
              <InputLabel sx={{ color: 'rgba(255,255,255,0.5)', '&.Mui-focused': { color: '#fff' } }}>Город</InputLabel>
              <Select value={city} onChange={(e) => setCity(e.target.value)} label="Город"
                sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 2, '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' }, '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.3)' }, '&.Mui-focused fieldset': { borderColor: '#fff' }, '& .MuiSelect-select': { color: '#f0ede8' }, '& .MuiSvgIcon-root': { color: 'rgba(255,255,255,0.4)' } }}
              >
                <MenuItem value=""><em>Все города ({uniqueCities.length})</em></MenuItem>
                {uniqueCities.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
              </Select>
            </FormControl>

            {/* Сфера */}
            <FormControl fullWidth size="small">
              <InputLabel sx={{ color: 'rgba(255,255,255,0.5)', '&.Mui-focused': { color: '#fff' } }}>Сфера деятельности</InputLabel>
              <Select value={sphere} onChange={(e) => setSphere(e.target.value)} label="Сфера деятельности"
                sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 2, '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' }, '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.3)' }, '&.Mui-focused fieldset': { borderColor: '#fff' }, '& .MuiSelect-select': { color: '#f0ede8' }, '& .MuiSvgIcon-root': { color: 'rgba(255,255,255,0.4)' } }}
              >
                <MenuItem value=""><em>Все сферы ({uniqueSpheres.length})</em></MenuItem>
                {uniqueSpheres.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>

          <Divider sx={{ my: 3, borderColor: 'rgba(255,255,255,0.08)' }} />

          {/* Кнопки */}
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button fullWidth variant="outlined" onClick={handleReset}
              sx={{ borderColor: 'rgba(255,255,255,0.2)', color: 'rgba(255,255,255,0.6)', fontWeight: 700, borderRadius: 3, py: 1.5, '&:hover': { bgcolor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.4)' } }}
            >
              Сбросить
            </Button>
            <Button fullWidth variant="contained" onClick={handleApply}
              sx={{ bgcolor: '#fff', color: '#080a0e', fontWeight: 700, borderRadius: 3, py: 1.5, '&:hover': { bgcolor: 'rgba(255,255,255,0.85)' } }}
            >
              Применить
            </Button>
          </Box>
        </Paper>
      </Fade>
    </Modal>
  );
};

export default ResidentsFilterPanel;