import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, User, Phone, Calendar, Eye, EyeOff, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import './AuthPages.css';

const RegisterPage = ({ setUser }) => {
    const [formData, setFormData] = useState({
        email: '', 
        name: '', 
        surname: '', 
        patronymic: '', 
        phone_number: '', 
        date_of_birth: '', 
        password: '', 
        password_confirm: ''
    });
    
    const [showPassword, setShowPassword] = useState(false);
    const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        
        if (errors[name]) {
            const newErrors = { ...errors };
            delete newErrors[name];
            setErrors(newErrors);
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setErrors({});
        setLoading(true);

        try {
            await api.post('register/', formData);
            const profileRes = await api.get('profile/full/');
            if (setUser) {
                setUser(profileRes.data.user_info);
            }
            toast.success('Регистрация успешна!');
            navigate('/profile'); 
        } catch (err) {
            if (err.response && err.response.data.errors) {
                setErrors(err.response.data.errors);
            } else if (err.response && err.response.data.error) {
                setErrors(err.response.data.error);
            } else {
                toast.error("Произошла ошибка при регистрации");
                console.error(err);
            }
        } finally {
            setLoading(false);
        }
    };

    const renderError = (fieldName) => (
        errors[fieldName] ? (
            <div className="auth-field-error">
                {Array.isArray(errors[fieldName]) ? errors[fieldName][0] : errors[fieldName]}
            </div>
        ) : null
    );

    return (
        <div className="auth-container">
            <div className="auth-background">
                <div className="auth-gradient"></div>
            </div>

            <div className="auth-card auth-card-register">
                <div className="auth-logo">
                    <div className="auth-logo-circle">
                        <UserPlus size={32} />
                    </div>
                </div>

                <h1 className="auth-title">Создать аккаунт</h1>
                <p className="auth-subtitle">Присоединяйтесь к AuroraDive 51</p>

                <form onSubmit={handleRegister} className="auth-form">
                    <div className="auth-input-group">
                        <label className="auth-label">Имя *</label>
                        <div className="auth-input-wrapper">
                            <User size={20} className="auth-input-icon" />
                            <input 
                                name="name"
                                type="text"
                                value={formData.name} 
                                onChange={handleChange}
                                className={`auth-input ${errors.name ? 'auth-input-error' : ''}`}
                                placeholder="Иван"
                                required
                            />
                        </div>
                        {renderError('name')}
                    </div>

                    <div className="auth-input-group">
                        <label className="auth-label">Фамилия *</label>
                        <div className="auth-input-wrapper">
                            <User size={20} className="auth-input-icon" />
                            <input 
                                name="surname"
                                type="text"
                                value={formData.surname} 
                                onChange={handleChange}
                                className={`auth-input ${errors.surname ? 'auth-input-error' : ''}`}
                                placeholder="Иванов"
                                required
                            />
                        </div>
                        {renderError('surname')}
                    </div>

                    <div className="auth-input-group">
                        <label className="auth-label">Отчество</label>
                        <div className="auth-input-wrapper">
                            <User size={20} className="auth-input-icon" />
                            <input 
                                name="patronymic"
                                type="text"
                                value={formData.patronymic} 
                                onChange={handleChange}
                                className={`auth-input ${errors.patronymic ? 'auth-input-error' : ''}`}
                                placeholder="Иванович"
                            />
                        </div>
                        {renderError('patronymic')}
                    </div>

                    <div className="auth-input-group">
                        <label className="auth-label">Email *</label>
                        <div className="auth-input-wrapper">
                            <Mail size={20} className="auth-input-icon" />
                            <input 
                                name="email"
                                type="email"
                                value={formData.email} 
                                onChange={handleChange}
                                className={`auth-input ${errors.email ? 'auth-input-error' : ''}`}
                                placeholder="ivan@mail.ru"
                                required
                            />
                        </div>
                        {renderError('email')}
                    </div>

                    <div className="auth-input-group">
                        <label className="auth-label">Телефон *</label>
                        <div className="auth-input-wrapper">
                            <Phone size={20} className="auth-input-icon" />
                            <input 
                                name="phone_number"
                                type="tel"
                                value={formData.phone_number} 
                                onChange={handleChange}
                                className={`auth-input ${errors.phone_number ? 'auth-input-error' : ''}`}
                                placeholder="+7 (900) 123-45-67"
                                required
                            />
                        </div>
                        {renderError('phone_number')}
                    </div>

                    <div className="auth-input-group">
                        <label className="auth-label">Дата рождения *</label>
                        <div className="auth-input-wrapper">
                            <Calendar size={20} className="auth-input-icon" />
                            <input 
                                name="date_of_birth"
                                type="date"
                                value={formData.date_of_birth} 
                                onChange={handleChange}
                                className={`auth-input ${errors.date_of_birth ? 'auth-input-error' : ''}`}
                                required
                            />
                        </div>
                        {renderError('date_of_birth')}
                    </div>

                    <div className="auth-input-group">
                        <label className="auth-label">Пароль *</label>
                        <div className="auth-input-wrapper">
                            <Lock size={20} className="auth-input-icon" />
                            <input 
                                name="password"
                                type={showPassword ? "text" : "password"}
                                value={formData.password} 
                                onChange={handleChange}
                                className={`auth-input ${errors.password ? 'auth-input-error' : ''}`}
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
                        {renderError('password')}
                    </div>

                    <div className="auth-input-group">
                        <label className="auth-label">Повторите пароль *</label>
                        <div className="auth-input-wrapper">
                            <Lock size={20} className="auth-input-icon" />
                            <input 
                                name="password_confirm"
                                type={showPasswordConfirm ? "text" : "password"}
                                value={formData.password_confirm} 
                                onChange={handleChange}
                                className={`auth-input ${errors.password_confirm ? 'auth-input-error' : ''}`}
                                required
                            />
                            <button
                                type="button"
                                className="auth-password-toggle"
                                onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                            >
                                {showPasswordConfirm ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                        {renderError('password_confirm')}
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
                                <UserPlus size={20} />
                                Создать аккаунт
                            </>
                        )}
                    </button>
                </form>

                <div className="auth-footer">
                    <p>
                        Уже есть аккаунт?{' '}
                        <Link to="/login" className="auth-link">
                            Войти
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default RegisterPage;
