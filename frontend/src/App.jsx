import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import HomePage from './pages/HomePage';
import ActivityDetailPage from './pages/ActivityDetailPage';
import BookingPage from './pages/BookingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import api from './api/axios';
import EquipmentListPage from './pages/EquipmentListPage';
import EquipmentDetailPage from './pages/EquipmentDetailPage';
import ShopPage from './pages/ShopPage';
import SouvenirDetailPage from './pages/SouvenirDetailPage';
import Footer from './components/Footer';
import Header from './components/Header';
import SwimmingFish from './components/SwimmingFish';
import './index.css'
import ResetPasswordPage from './pages/ResetPasswordPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';

function App() {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('cart');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
    api.get('profile/full/')
      .then(res => setUser(res.data.user_info))
      .catch(() => setUser(null));
  }, [cart]);
  return (
    <Router>
       <Toaster position="top-right" />
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <SwimmingFish count={10} />
        <Header user={user} setUser={setUser} />
        <main style={{ flex: 1 }}>   
          <Routes>
            <Route path="/" element={<HomePage user={user} />} />
            <Route path="/activity/:id" element={<ActivityDetailPage />} />
            <Route path="/souvenir/:id" element={<SouvenirDetailPage cart={cart} setCart={setCart} />} />
            <Route path="/booking/:id" element={<BookingPage user={user} />} />
            <Route path="/login" element={<LoginPage setUser={setUser} />} />
            <Route path="/gear" element={<EquipmentListPage />} />
            <Route path="/gear/:id" element={<EquipmentDetailPage />} />
            <Route path="/shop" element={<ShopPage user={user} cart={cart} setCart={setCart} />} />
            <Route path="/register" element={<RegisterPage setUser={setUser} />} />
            <Route path="/profile" element={<ProfilePage/>} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:uid/:token" element={<ResetPasswordPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

export default App;