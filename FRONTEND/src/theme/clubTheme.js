// src/theme/clubTheme.js — Club 500 · Refined Gold & Dark Theme
import { createTheme } from '@mui/material/styles';

const clubTheme = createTheme({
  palette: {
    mode: 'dark',
    background: {
      default: '#080a0e',
      paper: '#0f1117',
    },
    primary: {
      main: '#c9973a',       // gold
      light: '#e8be6d',
      dark: '#a07828',
    },
    secondary: {
      main: '#4f8ef7',       // electric blue
      light: '#7eb3ff',
      dark: '#2d6fd4',
    },
    text: {
      primary: '#f0ede8',
      secondary: '#9aa0a8',
    },
    warning: {
      main: '#f5a623',
    },
    success: {
      main: '#2ecc71',
    },
    error: {
      main: '#e74c3c',
    },
    divider: 'rgba(201,151,58,0.10)',
  },
  typography: {
    fontFamily: '"Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
    h4: {
      fontWeight: 800,
      letterSpacing: -0.5,
    },
    h5: {
      fontWeight: 700,
      letterSpacing: -0.3,
    },
    h6: {
      fontWeight: 700,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: 0.3,
    },
  },
  shape: {
    borderRadius: 16,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: `
        html, body, #root {
          background-color: #080a0e !important;
          color-scheme: dark only !important;
          min-height: 100vh;
        }

        body {
          background: #080a0e !important;
          background-attachment: fixed !important;
          color: #f0ede8;
          margin: 0;
          padding: 0;
        }

        body::before {
          content: '';
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: 
            radial-gradient(ellipse at 20% 0%, rgba(201,151,58,0.10) 0%, transparent 55%),
            radial-gradient(ellipse at 80% 100%, rgba(79,142,247,0.07) 0%, transparent 50%);
          pointer-events: none;
          z-index: 0;
        }

        @supports (-webkit-touch-callout: none) {
          html, body {
            min-height: -webkit-fill-available;
          }
        }

        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb {
          background: rgba(201,151,58,0.35);
          border-radius: 2px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(201,151,58,0.6);
        }

        input, select, textarea {
          font-size: 16px !important;
        }

        * {
          -webkit-tap-highlight-color: transparent;
        }
      `,
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundColor: '#0f1117',
          backgroundImage: 'none',
          borderRadius: 20,
          border: '1px solid rgba(201,151,58,0.08)',
          boxShadow: '0 4px 24px rgba(0,0,0,0.45)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 20,
          backgroundColor: '#0f1117',
          border: '1px solid rgba(201,151,58,0.08)',
          boxShadow: '0 4px 24px rgba(0,0,0,0.35)',
          backgroundImage: 'none',
          transition: 'all 0.25s ease',
          '&:hover': {
            border: '1px solid rgba(201,151,58,0.28)',
            boxShadow: '0 8px 32px rgba(201,151,58,0.12)',
            transform: 'translateY(-2px)',
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          textTransform: 'none',
          fontWeight: 600,
          fontSize: '0.95rem',
          padding: '10px 20px',
          transition: 'all 0.2s ease',
          '&:hover': {
            transform: 'translateY(-1px)',
          },
        },
        contained: {
          background: 'linear-gradient(135deg, #c9973a 0%, #a07828 100%)',
          color: '#080a0e',
          boxShadow: '0 4px 16px rgba(201,151,58,0.30)',
          '&:hover': {
            background: 'linear-gradient(135deg, #e8be6d 0%, #c9973a 100%)',
            boxShadow: '0 6px 20px rgba(201,151,58,0.45)',
          },
        },
        outlined: {
          borderColor: 'rgba(201,151,58,0.45)',
          color: '#e8be6d',
          '&:hover': {
            borderColor: '#c9973a',
            backgroundColor: 'rgba(201,151,58,0.08)',
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 14,
            backgroundColor: 'rgba(255,255,255,0.03)',
            '& fieldset': { borderColor: 'rgba(201,151,58,0.15)' },
            '&:hover fieldset': { borderColor: 'rgba(201,151,58,0.40)' },
            '&.Mui-focused fieldset': { borderColor: '#c9973a' },
          },
          '& .MuiInputLabel-root': {
            color: '#6b7280',
            '&.Mui-focused': { color: '#e8be6d' },
          },
          '& .MuiOutlinedInput-input': {
            color: '#f0ede8',
          },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: 'rgba(201,151,58,0.15)',
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: 'rgba(201,151,58,0.40)',
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: '#c9973a',
          },
          color: '#f0ede8',
        },
        icon: {
          color: '#9aa0a8',
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          '&:hover': {
            backgroundColor: 'rgba(201,151,58,0.10)',
          },
          '&.Mui-selected': {
            backgroundColor: 'rgba(201,151,58,0.18)',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          fontWeight: 600,
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          transition: 'all 0.2s ease',
          '&:hover': {
            backgroundColor: 'rgba(201,151,58,0.10)',
          },
        },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: 'rgba(201,151,58,0.08)',
        },
      },
    },
    MuiCircularProgress: {
      styleOverrides: {
        root: {
          color: '#c9973a',
        },
      },
    },
  },
});

export default clubTheme;
