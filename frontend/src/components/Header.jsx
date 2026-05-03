import { Anchor, GraduationCap, User, Home, LogOut } from 'lucide-react';
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Header.css';
import { STATIC_IMAGES } from '../constants/images'
import Wave from 'react-wavify';
import api from '../api/axios';

const Header = ({ user, setUser }) => {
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
        <header className="header">
            <div className="header-container">
                <div className="header-top">
                    <div className="header-brand" onClick={() => navigate('/')}>
                        <img src={STATIC_IMAGES.Logo} alt="AuroraDive 51" className="header-logo header-logo-combo header-logo-intro" />
                        <div className="header-brand-text">
                            <h1>AuroraDive 51</h1>
                            <p>Укажет путь к новым открытиям!</p>
                        </div>
                    </div>
                    <div className="header-user-section">
                        {user ? (
                            <>
                                <Link to="/profile" className="header-greeting">
                                    Здравствуйте, {user.full_name.split(' ')[1]}!
                                </Link>
                                <button className="header-logout-btn" onClick={handleLogout}>
                                    Выйти
                                </button>
                            </>
                        ) : (
                            <button className="header-greeting" onClick={() => navigate('/login')}>
                                Войти
                            </button>
                        )}
                    </div>
                </div>

                <nav className="header-nav">

                    <Link to="/" className="header-nav-link">Главная</Link>
                    <Link to="/shop" className="header-nav-link">Магазин</Link>
                    <Link to="/gear" className="header-nav-link">Снаряжение</Link>
                </nav>
            </div>

            <div className="header-waves" style={{ position: 'absolute', bottom: -8, width: '100%' }}>
                <Wave
                    fill="#000000"
                    paused={false}
                    opacity={0.5}
                    options={{
                        height: 60,
                        amplitude: 30,
                        speed: 0.2,
                        points: 4
                    }}
                />
            </div>
        </header>
    );
};

export default Header;
