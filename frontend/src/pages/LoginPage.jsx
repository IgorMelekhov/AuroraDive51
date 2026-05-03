import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, LogIn } from 'lucide-react';
import api from '../api/axios';
import './AuthPages.css';

const LoginPage = ({ setUser }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await api.post('login/', { email, password });
            const profileRes = await api.get('profile/full/');
            setUser(profileRes.data.user_info); 
            navigate('/profile');
        } catch (err) {
            setError('Неверный email или пароль');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-background">
                <div className="auth-gradient"></div>
            </div>

            <div className="auth-card">
                <div className="auth-logo">
                    <div className="auth-logo-circle">
                        <LogIn size={32} />
                    </div>
                </div>

                <h1 className="auth-title">Добро пожаловать!</h1>
                <p className="auth-subtitle">Войдите в свой аккаунт</p>
                
                {error && (
                    <div className="auth-error">
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin} className="auth-form">
                    <div className="auth-input-group">
                        <label className="auth-label">Электронная почта</label>
                        <div className="auth-input-wrapper">
                            <Mail size={20} className="auth-input-icon" />
                            <input 
                                type="email" 
                                value={email} 
                                onChange={(e) => setEmail(e.target.value)} 
                                className="auth-input"
                                placeholder="user@mail.ru"
                                required
                            />
                        </div>
                    </div>

                    <div className="auth-input-group">
                        <label className="auth-label">Пароль</label>
                        <div className="auth-input-wrapper">
                            <Lock size={20} className="auth-input-icon" />
                            <input 
                                type={showPassword ? "text" : "password"}
                                value={password} 
                                onChange={(e) => setPassword(e.target.value)} 
                                className="auth-input"
                                placeholder=""
                                required
                            />
                            <button
                                type="button"
                                className="auth-password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                    </div>

                    <button 
                        type="submit" 
                        className="auth-btn"
                        disabled={loading}
                    >
                        {loading ? (
                            <div className="auth-loader"></div>
                        ) : (
                            <>
                                <LogIn size={20} />
                                Войти
                            </>
                        )}
                    </button>
                </form>
                        <div style={{ 
    textAlign: 'center', 
    marginTop: '12px',
    marginBottom: '12px' 
}}>
    <Link 
        to="/forgot-password" 
        style={{ 
            color: 'var(--ice-blue)', 
            fontSize: '0.9rem',
            textDecoration: 'none'
        }}
    >
        Забыли пароль?
    </Link>
</div>
                <div className="auth-footer">
                    <p>
                        Нет аккаунта?{' '}
                        <Link to="/register" className="auth-link">
                            Зарегистрироваться
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
