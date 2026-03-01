import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Box, Typography } from '@mui/material';

const NAV_ITEMS = [
  { path: '/',         icon: '⚡',  label: 'События'   },
  { path: '/residents', icon: '👥',  label: 'Резиденты' },
  { path: '/random-coffee', icon: '☕', label: 'Кофе'  },
  { path: '/profile',  icon: '👤',  label: 'Профиль'   },
];

const BottomBar = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <Box sx={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 1200,
      background: 'rgba(10, 10, 15, 0.92)',
      backdropFilter: 'blur(24px)',
      WebkitBackdropFilter: 'blur(24px)',
      borderTop: '1px solid rgba(255,255,255,0.06)',
      pb: 'env(safe-area-inset-bottom, 0px)',
      '&::before': {
        content: '""',
        position: 'absolute',
        top: 0,
        left: '5%',
        right: '5%',
        height: '1px',
        background: 'linear-gradient(90deg, transparent, rgba(124,58,237,0.4), rgba(6,182,212,0.4), transparent)',
      }
    }}>
      <Box sx={{
        display: 'grid',
        gridTemplateColumns: `repeat(${NAV_ITEMS.length}, 1fr)`,
        maxWidth: 480,
        mx: 'auto',
        px: 1,
      }}>
        {NAV_ITEMS.map(({ path, icon, label }) => {
          const active = pathname === path;
          return (
            <Box
              key={path}
              onClick={() => navigate(path)}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 0.3,
                py: 1.2,
                cursor: 'pointer',
                position: 'relative',
                transition: 'all 0.2s ease',
                '&:active': { transform: 'scale(0.92)' },
              }}
            >
              {/* Active indicator dot */}
              {active && (
                <Box sx={{
                  position: 'absolute',
                  top: 6,
                  width: 32,
                  height: 3,
                  borderRadius: '0 0 3px 3px',
                  background: 'linear-gradient(90deg, #7c3aed, #06b6d4)',
                  boxShadow: '0 0 10px rgba(124,58,237,0.7)',
                }} />
              )}

              <Box sx={{
                fontSize: '1.4rem',
                lineHeight: 1,
                mt: active ? 0 : 0,
                filter: active
                  ? 'drop-shadow(0 0 8px rgba(124,58,237,0.8))'
                  : 'none',
                transform: active ? 'scale(1.15)' : 'scale(1)',
                transition: 'all 0.2s ease',
              }}>
                {icon}
              </Box>
              <Typography sx={{
                fontSize: '0.65rem',
                fontWeight: active ? 700 : 500,
                color: active ? '#a78bfa' : '#475569',
                letterSpacing: '0.02em',
                transition: 'color 0.2s ease',
              }}>
                {label}
              </Typography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};

export default BottomBar;
