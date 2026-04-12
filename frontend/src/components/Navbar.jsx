import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Anchor, GraduationCap, User, Home, LogOut } from 'lucide-react';
import './Navbar.css';  
import { STATIC_IMAGES } from '../constants/images'

const Navbar = ({ user, setUser }) => {
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            await api.post('logout/');
            setUser(null);
            window.location.href = '/login';
        } catch (err) {
            console.error('Ошибка при выходе:', err);
            navigate('/login');
        }
    };

    return (
        <nav className="navbar">  
            <div className="navbar-container">
                <div className="navbar-logo" onClick={() => navigate('/')}>
                    <img src={STATIC_IMAGES.Logo}  alt="" />
                    <span className="navbar-logo-text">AuroraDive 51</span>
                </div>

                <div className="navbar-links">
                    <Link to="/" className="navbar-link">
                        <Home size={18} /> Главная
                    </Link>
                    <Link to="/shop" className="navbar-link">
                        <GraduationCap size={18} /> Магазин
                    </Link>
                    <Link to="/gear" className="navbar-link">
                        <User size={18} /> Снаряжение
                    </Link>
                    
                    {user ? (
                        <>
                            <Link to="/profile" className="navbar-user-greeting">
                                Привет, {user.full_name.split(' ')[1]}!
                            </Link>
                            <button className="navbar-logout-btn" onClick={handleLogout}>
                                <LogOut size={16} /> Выйти
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="navbar-link">Войти</Link>
                            <Link to="/register" className="navbar-link">Регистрация</Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
