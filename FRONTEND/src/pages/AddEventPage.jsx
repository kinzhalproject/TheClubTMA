// src/pages/AddEventPage.jsx
import React, { useState, useContext } from 'react';
import {
    Container,
    TextField,
    Button,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    FormControlLabel,
    Switch,
    Alert,
    InputAdornment,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import HeaderBar from '../components/HeaderBar';
import { UserContext } from '../context/UserContext';
import BottomBar from '../components/BottomBar';

const AddEventPage = () => {
    const { user } = useContext(UserContext);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        date: '',
        location: { name: '', address: '' },
        category: '',
        type: 'OFFLINE',
        isFeatured: false,
        price: 0,
        imageFile: null,
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handlePriceChange = (e) => {
        const value = e.target.value;
        const numValue = value === '' ? 0 : parseFloat(value);
        setFormData((prev) => ({ ...prev, price: isNaN(numValue) ? 0 : Math.max(0, numValue) }));
    };

    const handleLocationChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            location: { ...prev.location, [name]: value },
        }));
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        setFormData((prev) => ({ ...prev, imageFile: file }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        if (!user?.telegramId) {
            setError('Пользователь не авторизован');
            setLoading(false);
            return;
        }

        const formDataToSend = new FormData();
        formDataToSend.append('title', formData.title);
        formDataToSend.append('description', formData.description);
        formDataToSend.append('date', new Date(formData.date).toISOString());
        formDataToSend.append('location', JSON.stringify(formData.location));
        formDataToSend.append('category', formData.category);
        formDataToSend.append('type', formData.type);
        formDataToSend.append('isFeatured', formData.isFeatured);
        formDataToSend.append('userId', user.telegramId);

        if (formData.price > 0) {
            formDataToSend.append('price', formData.price);
        }

        if (formData.imageFile) {
            formDataToSend.append('image', formData.imageFile);
        }

        try {
            const response = await apiService.addEvent(formDataToSend);
            if (response.success) {
                alert('Событие успешно добавлено!');
                navigate('/');
            } else {
                throw new Error(response.message || 'Неизвестная ошибка');
            }
        } catch (err) {
            console.error('Ошибка:', err);
            setError(err.response?.data?.message || err.message || 'Ошибка');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Container
            maxWidth="sm"
            sx={{
                py: 2,
                pb: 10,
                '@media (max-width: 600px)': {
                    fontSize: '16px',
                },
            }}
        >
            <style>{`
        /* Предотвращаем автозум на iPhone при фокусе */
        @supports (-webkit-touch-callout: none) {
          input, select, textarea {
            font-size: 16px !important;
          }
          input[type="text"],
          input[type="email"],
          input[type="tel"],
          input[type="number"],
          input[type="date"],
          input[type="datetime-local"],
          textarea,
          select {
            font-size: 16px !important;
          }
        }
      `}</style>

            <HeaderBar title="Добавить событие" />

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <form onSubmit={handleSubmit}>
                <TextField
                    fullWidth
                    label="Название"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    margin="normal"
                    required
                    inputProps={{
                        style: { fontSize: '16px' },
                        autoComplete: 'off',
                    }}
                />

                <TextField
                    fullWidth
                    label="Описание"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    margin="normal"
                    multiline
                    rows={4}
                    required
                    inputProps={{
                        style: { fontSize: '16px' },
                        inputMode: 'text',
                    }}
                />

                <TextField
                    fullWidth
                    label="Дата и время"
                    type="datetime-local"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    margin="normal"
                    InputLabelProps={{ shrink: true }}
                    required
                    inputProps={{
                        style: { fontSize: '16px' },
                    }}
                />

                <TextField
                    fullWidth
                    label="Место (название)"
                    name="name"
                    value={formData.location.name}
                    onChange={handleLocationChange}
                    margin="normal"
                    inputProps={{
                        style: { fontSize: '16px' },
                        inputMode: 'text',
                    }}
                />

                <TextField
                    fullWidth
                    label="Адрес"
                    name="address"
                    value={formData.location.address}
                    onChange={handleLocationChange}
                    margin="normal"
                    inputProps={{
                        style: { fontSize: '16px' },
                        inputMode: 'text',
                    }}
                />

                <TextField
                    fullWidth
                    label="Категория"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    margin="normal"
                    required
                    inputProps={{
                        style: { fontSize: '16px' },
                        inputMode: 'text',
                    }}
                />

                <FormControl fullWidth margin="normal">
                    <InputLabel sx={{ fontSize: '16px' }}>Тип</InputLabel>
                    <Select
                        name="type"
                        value={formData.type}
                        onChange={handleChange}
                        label="Тип"
                        inputProps={{
                            style: { fontSize: '16px' },
                        }}
                        MenuProps={{
                            PaperProps: {
                                sx: {
                                    maxHeight: 'calc(100% - 50px)',
                                    width: '100%',
                                },
                            },
                        }}
                    >
                        <MenuItem value="OFFLINE">Оффлайн</MenuItem>
                        <MenuItem value="ONLINE">Онлайн</MenuItem>
                        <MenuItem value="HYBRID">Гибрид</MenuItem>
                    </Select>
                </FormControl>

                <TextField
                    fullWidth
                    label="Цена входа"
                    name="price"
                    type="number"
                    value={formData.price > 0 ? formData.price : ''}
                    onChange={handlePriceChange}
                    margin="normal"
                    placeholder="0"
                    InputProps={{
                        startAdornment: formData.price > 0 ? <InputAdornment position="start">₽</InputAdornment> : null,
                        inputProps: {
                            min: 0,
                            step: 1,
                            style: { fontSize: '16px' },
                            inputMode: 'decimal',
                        },
                    }}
                    helperText={
                        formData.price > 0
                            ? `Стоимость: ${formData.price} ₽`
                            : 'Оставьте пустым — бесплатно'
                    }
                />

                <TextField
                    fullWidth
                    type="file"
                    onChange={handleImageChange}
                    margin="normal"
                    inputProps={{
                        accept: 'image/*',
                        style: { fontSize: '16px' },
                    }}
                />

                <FormControlLabel
                    control={
                        <Switch
                            checked={formData.isFeatured}
                            onChange={(e) => setFormData((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                        />
                    }
                    label="Рекомендуемое событие"
                    sx={{
                        '& .MuiFormControlLabel-label': {
                            fontSize: '16px',
                        },
                    }}
                />

                <Button
                    type="submit"
                    variant="contained"
                    fullWidth
                    size="large"
                    sx={{
                        mt: 3,
                        mb: 7,
                        fontSize: '16px',
                    }}
                    disabled={loading}
                >
                    {loading ? 'Добавление...' : 'Добавить событие'}
                </Button>
            </form>

            <BottomBar />
        </Container>
    );
};

export default AddEventPage;