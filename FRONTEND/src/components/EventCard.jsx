import React from 'react';
import { Card, CardContent, CardMedia, Typography, Box, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';

dayjs.locale('ru');

const TYPE_CONFIG = {
  ONLINE:  { label: 'Онлайн',   icon: '🖥', color: '#67e8f9', bg: 'rgba(6,182,212,0.12)',  border: 'rgba(6,182,212,0.25)'  },
  OFFLINE: { label: 'Оффлайн',  icon: '📍', color: '#a78bfa', bg: 'rgba(124,58,237,0.12)', border: 'rgba(124,58,237,0.25)' },
  HYBRID:  { label: 'Гибрид',   icon: '🔀', color: '#34d399', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.25)' },
};

const EventCard = ({ event }) => {
  const navigate = useNavigate();
  const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000';

  const handleClick = () => {
    if (event?._id) navigate(`/event/${event._id}`);
  };

  const getImageUrl = (imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http') || imagePath.startsWith('//')) return imagePath;
    return `${API_BASE_URL}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
  };

  const imageUrl = getImageUrl(event.image);
  const typeConfig = TYPE_CONFIG[event.type] || TYPE_CONFIG.OFFLINE;
  const isFeatured = event.isFeatured;

  return (
    <Card
      onClick={handleClick}
      sx={{
        cursor: 'pointer',
        background: isFeatured
          ? 'linear-gradient(145deg, #1a1128 0%, #12121a 100%)'
          : '#12121a',
        borderRadius: '20px',
        mb: 2,
        overflow: 'hidden',
        border: isFeatured
          ? '1px solid rgba(124,58,237,0.4)'
          : '1px solid rgba(255,255,255,0.07)',
        boxShadow: isFeatured
          ? '0 8px 32px rgba(124,58,237,0.2)'
          : '0 4px 16px rgba(0,0,0,0.3)',
        transition: 'all 0.25s ease',
        position: 'relative',
        '&:hover': {
          transform: 'translateY(-4px)',
          border: '1px solid rgba(124,58,237,0.35)',
          boxShadow: '0 12px 40px rgba(124,58,237,0.2)',
        },
        '&:active': {
          transform: 'scale(0.98)',
        }
      }}
    >
      {/* Featured badge */}
      {isFeatured && (
        <Box sx={{
          position: 'absolute',
          top: 12,
          right: 12,
          zIndex: 10,
          background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
          color: 'white',
          fontSize: '0.7rem',
          fontWeight: 800,
          px: 1.2,
          py: 0.4,
          borderRadius: '8px',
          letterSpacing: '0.08em',
          boxShadow: '0 4px 12px rgba(124,58,237,0.5)',
        }}>
          ⭐ ТОП
        </Box>
      )}

      {/* Image */}
      {imageUrl && (
        <CardMedia
          component="img"
          image={imageUrl}
          alt={event.title}
          sx={{
            height: 170,
            objectFit: 'cover',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
          }}
          onError={(e) => { e.target.style.display = 'none'; }}
        />
      )}

      {/* No image placeholder with gradient */}
      {!imageUrl && (
        <Box sx={{
          height: 80,
          background: 'linear-gradient(135deg, rgba(124,58,237,0.15) 0%, rgba(6,182,212,0.08) 100%)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '2rem',
        }}>
          ⚡
        </Box>
      )}

      <CardContent sx={{ p: 2 }}>
        {/* Header row: type chip + date */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.2 }}>
          <Box sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.5,
            px: 1.2,
            py: 0.4,
            borderRadius: '8px',
            background: typeConfig.bg,
            border: `1px solid ${typeConfig.border}`,
          }}>
            <span style={{ fontSize: '0.8rem' }}>{typeConfig.icon}</span>
            <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: typeConfig.color }}>
              {typeConfig.label}
            </Typography>
          </Box>

          <Typography sx={{
            fontSize: '0.78rem',
            fontWeight: 600,
            color: '#64748b',
          }}>
            {dayjs(event?.date).format('DD MMM, HH:mm')}
          </Typography>
        </Box>

        {/* Title */}
        <Typography
          variant="h6"
          sx={{
            fontWeight: 800,
            fontSize: '1rem',
            lineHeight: 1.3,
            mb: 0.8,
            color: '#f1f5f9',
            letterSpacing: '-0.01em',
          }}
        >
          {event?.title || 'Без названия'}
        </Typography>

        {/* Location */}
        {(event?.location?.name || event?.location?.address) && (
          <Typography sx={{
            fontSize: '0.8rem',
            color: '#64748b',
            mb: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
          }}>
            <span>📍</span>
            <span>
              {event.location.name && <strong style={{ color: '#94a3b8' }}>{event.location.name}</strong>}
              {event.location.name && event.location.address && ' · '}
              {event.location.address}
            </span>
          </Typography>
        )}

        {/* Description */}
        <Typography sx={{
          fontSize: '0.82rem',
          color: '#64748b',
          lineHeight: 1.5,
          mb: 1.5,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>
          {event?.description || 'Описание отсутствует'}
        </Typography>

        {/* Footer: category + price + participants */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
          {event?.category && (
            <Box sx={{
              px: 1.2,
              py: 0.3,
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
              fontSize: '0.72rem',
              fontWeight: 600,
              color: '#94a3b8',
            }}>
              {event.category}
            </Box>
          )}

          {event.price > 0 ? (
            <Box sx={{
              px: 1.2,
              py: 0.3,
              borderRadius: '8px',
              background: 'rgba(245,158,11,0.12)',
              border: '1px solid rgba(245,158,11,0.25)',
              fontSize: '0.78rem',
              fontWeight: 800,
              color: '#f59e0b',
              ml: 'auto',
            }}>
              {event.price} ₽
            </Box>
          ) : (
            <Box sx={{
              px: 1.2,
              py: 0.3,
              borderRadius: '8px',
              background: 'rgba(16,185,129,0.12)',
              border: '1px solid rgba(16,185,129,0.25)',
              fontSize: '0.72rem',
              fontWeight: 700,
              color: '#10b981',
              ml: 'auto',
            }}>
              Бесплатно
            </Box>
          )}

          {event?.participants?.length > 0 && (
            <Typography sx={{ fontSize: '0.75rem', color: '#475569' }}>
              👥 {event.participants.length}
            </Typography>
          )}
        </Box>

        {/* CTA Button */}
        <Button
          variant="contained"
          fullWidth
          size="small"
          onClick={(e) => { e.stopPropagation(); handleClick(); }}
          sx={{
            background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
            color: 'white',
            fontWeight: 700,
            py: 1.1,
            borderRadius: '12px',
            fontSize: '0.88rem',
            letterSpacing: '0.02em',
            boxShadow: '0 4px 16px rgba(124,58,237,0.3)',
            border: 'none',
            transition: 'all 0.2s ease',
            '&:hover': {
              background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
              boxShadow: '0 6px 24px rgba(124,58,237,0.5)',
              transform: 'translateY(-1px)',
            },
            '&:active': {
              transform: 'scale(0.98)',
            }
          }}
        >
          Узнать подробнее →
        </Button>
      </CardContent>
    </Card>
  );
};

export default EventCard;
