import React from 'react';
import { Box, Typography, IconButton } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const HeaderBar = ({ title }) => {
  const navigate = useNavigate();

  return (
    <Box sx={{
      position: 'sticky',
      top: 0,
      backgroundColor: 'transparent',
      px: 2,
      py: 1.5,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      zIndex: 1000,
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        {/* Logo dot */}
        <Box sx={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #7c3aed, #06b6d4)',
          boxShadow: '0 0 10px rgba(124, 58, 237, 0.8)',
          animation: 'pulse 2s ease-in-out infinite',
          '@keyframes pulse': {
            '0%, 100%': { opacity: 1, transform: 'scale(1)' },
            '50%': { opacity: 0.7, transform: 'scale(1.3)' },
          }
        }} />
        <Typography
          variant="h6"
          sx={{
            fontWeight: 900,
            fontSize: '1.15rem',
            letterSpacing: '0.05em',
            background: 'linear-gradient(135deg, #a78bfa 0%, #67e8f9 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          THE CLUB
        </Typography>
        {/* Lightning badge */}
        <Box sx={{
          background: 'rgba(124, 58, 237, 0.15)',
          border: '1px solid rgba(124, 58, 237, 0.3)',
          borderRadius: '8px',
          px: 0.8,
          py: 0.2,
          fontSize: '0.7rem',
          color: '#a78bfa',
          fontWeight: 700,
          letterSpacing: '0.05em',
        }}>
          PRO
        </Box>
      </Box>

      <IconButton
        onClick={() => navigate('/profile')}
        sx={{
          width: 40,
          height: 40,
          background: 'rgba(124, 58, 237, 0.12)',
          border: '1px solid rgba(124, 58, 237, 0.25)',
          borderRadius: '12px',
          fontSize: '1.1rem',
          transition: 'all 0.2s ease',
          '&:hover': {
            background: 'rgba(124, 58, 237, 0.2)',
            border: '1px solid rgba(124, 58, 237, 0.5)',
            transform: 'scale(1.05)',
            boxShadow: '0 4px 16px rgba(124, 58, 237, 0.3)',
          }
        }}
      >
        👤
      </IconButton>
    </Box>
  );
};

export default HeaderBar;
