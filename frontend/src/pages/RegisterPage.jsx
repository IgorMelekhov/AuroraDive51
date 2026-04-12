import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';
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
    
    const [errors, setErrors] = useState({});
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

        try {
            await api.post('register/', formData);
            const profileRes = await api.get('profile/full/');
            if (setUser) {
                setUser(profileRes.data.user_info);
            }
            navigate('/profile'); 
            
        } catch (err) {
            if (err.response && err.response.data.errors) {
                setErrors(err.response.data.errors);
            } else if (err.response && err.response.data.error) {
                setErrors(err.response.data.error);
            } else {
                toast.error("Произошла ошибка при регистрации. Проверьте консоль.");
                console.error(err);
            }
        }
    };

    const renderError = (fieldName) => (
        errors[fieldName] ? (
            <span style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '-10px', marginBottom: '5px', display: 'block', textAlign: 'left' }}>
                {errors[fieldName][0]}
            </span>
        ) : null
    );

    return (
        <div style={styles.container}>
            <form onSubmit={handleRegister} style={styles.card}>
                <h1 style={styles.title}>Регистрация</h1>
                
                <input name="name" placeholder="Имя" value={formData.name} onChange={handleChange} 
                    style={{...styles.input, borderColor: errors.name ? '#ef4444' : '#333'}} required />
                {renderError('name')}

                <input name="surname" placeholder="Фамилия" value={formData.surname} onChange={handleChange} 
                    style={{...styles.input, borderColor: errors.surname ? '#ef4444' : '#333'}} required />
                {renderError('surname')}

                <input name="patronymic" placeholder="Отчество" value={formData.patronymic} onChange={handleChange} 
                    style={{...styles.input, borderColor: errors.patronymic ? '#ef4444' : '#333'}} />
                {renderError('patronymic')}

                <input name="email" type="email" placeholder="Email" value={formData.email} onChange={handleChange} 
                    style={{...styles.input, borderColor: errors.email ? '#ef4444' : '#333'}} required />
                {renderError('email')}

                <input name="phone_number" type='tel' placeholder="Телефон" value={formData.phone_number} onChange={handleChange} 
                    style={{...styles.input, borderColor: errors.phone_number ? '#ef4444' : '#333'}} required />
                {renderError('phone_number')}

                <label style={{fontSize: '0.8rem', color: '#666', textAlign: 'left'}}>Дата рождения:</label>
                <input name="date_of_birth" type="date" value={formData.date_of_birth} onChange={handleChange} 
                    style={{...styles.input, borderColor: errors.date_of_birth ? '#ef4444' : '#333'}} required />
                {renderError('date_of_birth')}

                <input name="password" type="password" placeholder="Пароль" value={formData.password} onChange={handleChange} 
                    style={{...styles.input, borderColor: errors.password ? '#ef4444' : '#333'}} required />
                {renderError('password')}

                <input name="password_confirm" type="password" placeholder="Повторите пароль" value={formData.password_confirm} onChange={handleChange} 
                    style={{...styles.input, borderColor: errors.password_confirm ? '#ef4444' : '#333'}} required />
                {renderError('password_confirm')}
                
                <button type="submit" style={styles.btn}>Создать аккаунт</button>
                
                <p style={styles.footer}>
                    Уже есть аккаунт? <Link to="/login" style={styles.link}>Авторизация</Link>
                </p>
            </form>
        </div>
    );
};

const styles = {
    container: { background: '#050505', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', padding: '20px' },
    card: { background: '#111', padding: '30px', borderRadius: '20px', border: '1px solid #222', width: '100%', maxWidth: '450px', display: 'flex', flexDirection: 'column', gap: '15px' },
    title: { textAlign: 'center', marginBottom: '10px' },
    input: { background: '#1a1a1a', border: '1px solid #333', padding: '12px', borderRadius: '10px', color: 'white', outline: 'none' },
    footer: { textAlign: 'center', marginTop: '10px', color: '#666' },
    link: { color: '#2563eb', textDecoration: 'none' },
    btn: { background: '#2563eb', color: 'white', border: 'none', padding: '15px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }
};

export default RegisterPage;