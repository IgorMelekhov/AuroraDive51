import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import './AuthPages.css';

const ForgotPasswordPage = () => {
    const [email, setEmail] = useState('');
    const [emailError, setEmailError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [emailSent, setEmailSent] = useState(false);

    const validate = () => {
        if (!email.trim()) {
            setEmailError('Введите email');
            return false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setEmailError('Некорректный формат email');
            return false;
        }
        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validate()) return;

        setEmailError('');
        setIsLoading(true);

        try {
            await api.post('password-reset/request/', { email });
            setEmailSent(true);
            toast.success('Письмо отправлено! Проверьте почту');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Ошибка отправки');
        } finally {
            setIsLoading(false);
        }
    };

    if (emailSent) {
        return (
            <div className="auth-container">
                <div className="auth-background">
                    <div className="auth-gradient"></div>
                </div>
                <div className="auth-card">
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '4rem', marginBottom: '20px' }}>✉️</div>
                        <h2 className="auth-title">Письмо отправлено!</h2>
                        <p className="auth-subtitle" style={{ marginBottom: '8px' }}>
                            Мы отправили письмо со ссылкой для сброса пароля на адрес:
                        </p>
                        <p style={{ color: '#3b82f6', fontWeight: 'bold', marginBottom: '16px' }}>
                            {email}
                        </p>
                        <p className="auth-subtitle" style={{ marginBottom: '24px' }}>
                            Ссылка действительна в течение 24 часов.
                            <br />
                            Не забудьте проверить папку «Спам»!
                        </p>
                        <Link to="/login" className="auth-btn" style={{ textDecoration: 'none' }}>
                            Вернуться к входу
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="auth-container">
            <div className="auth-background">
                <div className="auth-gradient"></div>
            </div>
            <div className="auth-card">
                <h2 className="auth-title">Забыли пароль?</h2>
                <p className="auth-subtitle">
                    Введите ваш email, и мы отправим ссылку для сброса пароля
                </p>

                <form onSubmit={handleSubmit} className="auth-form" noValidate>
                    <div className="auth-input-group">
                        <label className="auth-label">Email</label>
                        <div className="auth-input-wrapper">
                            <Mail size={20} className="auth-input-icon" />
                            <input
                                type="email"
                                className={`auth-input${emailError ? ' auth-input-error' : ''}`}
                                placeholder="your@email.com"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    if (emailError) setEmailError('');
                                }}
                                disabled={isLoading}
                                autoComplete="email"
                            />
                        </div>
                        {emailError && (
                            <span className="auth-field-error">{emailError}</span>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="auth-btn"
                        disabled={isLoading}
                    >
                        {isLoading ? <div className="auth-loader"></div> : 'Отправить ссылку'}
                    </button>
                </form>

                <div className="auth-footer">
                    <p>
                        <Link to="/login" className="auth-link">
                            ← Вернуться к входу
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ForgotPasswordPage;