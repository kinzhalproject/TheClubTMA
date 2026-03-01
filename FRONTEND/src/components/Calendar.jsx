// src/components/Calendar.jsx
import React from 'react';
import Calendar, { CenturyView } from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { Box, Typography } from '@mui/material';

const CalendarComponent = ({ selectedDate, onDateChange }) => {
  return (
    <Box>
      <Typography variant="h6" fontWeight="bold" gutterBottom>
        Календарь
      </Typography>
      <Calendar
        onChange={onDateChange}
        value={selectedDate}
        locale="ru-RU"
        formatDay={(locale, date) => date.toLocaleDateString('ru-RU', { day: 'numeric' })}
      />
    </Box>
  );
};

export default CalendarComponent;