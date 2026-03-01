// src/App.jsx
import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import EventsPage from './pages/EventsPage';
import EventDetailPage from './pages/EventDetailPage';
import ResidentsPage from './pages/ResidentsPage';
import RandomCoffeePage from './pages/RandomCoffeePage';
import AdminRandomCoffeePage from './pages/AdminRandomCoffeePage'; // НОВОЕ
import ProfilePage from './pages/ProfilePage';
import AddEventPage from './pages/AddEventPage';
import PaymentPage from './pages/PaymentPage';

function App() {
  const [isTgReady, setIsTgReady] = useState(false);

  useEffect(() => {
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp;
      tg.ready();
      tg.expand();
      // tg.setHeaderColor('#ffffffff');
      // tg.setBackgroundColor('#ffffffff');
      setIsTgReady(true);
    } else {
      setIsTgReady(true);
    }
  }, []);

  if (!isTgReady) {
    return <div>Загрузка...</div>;
  }

  return (
    // <UserProvider>
    //   <SubscriptionGuard>
        <Router>
          <Routes>
            {/* Защищенные маршруты */}
            <Route path="/" element={<EventsPage />} />
            <Route path="/event/:id" element={<EventDetailPage />} />
            <Route path="/event/:id/pay" element={<PaymentPage />} />
            <Route path="/residents" element={<ResidentsPage />} />
            <Route path="/random-coffee" element={<RandomCoffeePage />} />
            <Route path="/admin/random-coffee" element={<AdminRandomCoffeePage />} /> {/* НОВОЕ */}
            
            {/* Доступные всем маршруты */}
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/add-event" element={<AddEventPage />} />
          </Routes>
        </Router>
    //   </SubscriptionGuard>
    // </UserProvider>
  );
}

export default App;