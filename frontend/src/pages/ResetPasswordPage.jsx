import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Lock, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import './AuthPages.css';

const ResetPasswordPage = () => {
    const { uid, token } = useParams();
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [errors, setErrors] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (!uid || !token) {
            toast.error('Неверная ссылка для сброса пароля');
            navigate('/login');
        }
    }, [uid, token, navigate]);

    // Та же логика что в validate_password на бэкенде (forms.py)
    const validatePassword = (pwd) => {
        const errs = [];
        if (pwd.length < 8)
            errs.push('Не менее 8 символов');
        if (!/[A-ZА-ЯЁ]/.test(pwd))
            errs.push('хотя бы одна заглавная буква');
        if (!/[a-zа-яё]/.test(pwd))
            errs.push('хотя бы одна строчная буква');
        if (!/[0-9]/.test(pwd))
            errs.push('хотя бы одна цифра');
        return errs;
    };

    const validate = () => {
        const newErrors = {};

        if (!password) {
            newErrors.password = 'Введите пароль';
        } else {
            const pwdErrors = validatePassword(password);
            if (pwdErrors.length > 0) {
                newErrors.password = 'Пароль должен содержать: ' + pwdErrors.join(', ');
            }
        }

        if (!confirmPassword) {
            newErrors.confirmPassword = 'Повторите пароль';
        } else if (password !== confirmPassword) {
            newErrors.confirmPassword = 'Пароли не совпадают';
        }

        return newErrors;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const validationErrors = validate();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        setErrors({});
        setIsLoading(true);

        try {
            await api.post('password-reset/confirm/', {
                uid,
                token,
                new_password: password
            });

            setIsSuccess(true);
            toast.success('Пароль успешно изменён!');

            setTimeout(() => {
                navigate('/login');
            }, 2000);

        } catch (err) {
            toast.error(err.response?.data?.error || 'Ошибка сброса пароля');
        } finally {
            setIsLoading(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="auth-container">
                <div className="auth-background">
                    <div className="auth-gradient"></div>
                </div>
                <div className="auth-card">
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '4rem', marginBottom: '20px' }}>✅</div>
                        <h2 className="auth-title">Пароль изменён!</h2>
                        <p className="auth-subtitle" style={{ marginBottom: '24px' }}>
                            Ваш пароль успешно изменён.
                            <br />
                            Переадресация на страницу входа...
                        </p>
                        <Link to="/login" className="auth-btn" style={{ textDecoration: 'none' }}>
                            Войти сейчас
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
                <h2 className="auth-title">Установить новый пароль</h2>
                <p className="auth-subtitle">
                    Введите новый пароль для вашего аккаунта
                </p>

                <form onSubmit={handleSubmit} className="auth-form" noValidate>
                    <div className="auth-input-group">
                        <label className="auth-label">Новый пароль</label>
                        <div className="auth-input-wrapper">
                            <Lock size={20} className="auth-input-icon" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                className={`auth-input${errors.password ? ' auth-input-error' : ''}`}
                                placeholder="Минимум 8 символов"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    if (errors.password) setErrors(prev => ({ ...prev, password: '' }));
                                }}
                                disabled={isLoading}
                                autoComplete="new-password"
                            />
                            <button
                                type="button"
                                className="auth-password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                        {errors.password
                            ? <span className="auth-field-error">{errors.password}</span>
                            : <small style={{ color: '#888', fontSize: '0.8rem', marginTop: '2px' }}>
                                Заглавная и строчная буква, цифра, не менее 8 символов
                              </small>
                        }
                    </div>

                    <div className="auth-input-group">
                        <label className="auth-label">Подтвердите пароль</label>
                        <div className="auth-input-wrapper">
                            <Lock size={20} className="auth-input-icon" />
                            <input
                                type={showConfirm ? 'text' : 'password'}
                                className={`auth-input${errors.confirmPassword ? ' auth-input-error' : ''}`}
                                placeholder="Повторите пароль"
                                value={confirmPassword}
                                onChange={(e) => {
                                    setConfirmPassword(e.target.value);
                                    if (errors.confirmPassword) setErrors(prev => ({ ...prev, confirmPassword: '' }));
                                }}
                                disabled={isLoading}
                                autoComplete="new-password"
                            />
                            <button
                                type="button"
                                className="auth-password-toggle"
                                onClick={() => setShowConfirm(!showConfirm)}
                            >
                                {showConfirm ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                        {errors.confirmPassword && (
                            <span className="auth-field-error">{errors.confirmPassword}</span>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="auth-btn"
                        disabled={isLoading}
                    >
                        {isLoading ? <div className="auth-loader"></div> : 'Установить пароль'}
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

export default ResetPasswordPage;