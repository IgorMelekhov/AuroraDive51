import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';


const LoginPage = ({ setUser }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            const response = await api.post('login/', { email, password });
            const profileRes = await api.get('profile/full/');
            setUser(profileRes.data.user_info); 
            console.log('Успешный вход:', response.data);
            navigate('/profile');
        } catch (err) {
            setError('Неверный email или пароль');
            console.error(err);
        }
    };

    return (
        <div style={styles.container}>
            <form onSubmit={handleLogin} style={styles.card}>
                <h1 style={styles.title}>Авторизация</h1>
                
                {error && <p style={styles.error}>{error}</p>}

                <div style={styles.inputGroup}>
                    <label>Электронная почта:</label>
                    <input 
                        type="email" 
                        value={email} 
                        onChange={(e) => setEmail(e.target.value)} 
                        style={styles.input}
                        placeholder="igor@mail.ru"
                        required
                    />
                </div>

                <div style={styles.inputGroup}>
                    <label>Пароль:</label>
                    <input 
                        type="password" 
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        style={styles.input}
                        required
                    />
                </div>

                <button type="submit" style={styles.btn}>Войти</button>
                
                <p style={styles.footer}>
                    Нет аккаунта? <a href="/register" style={styles.link}> Регистрация</a>
                </p>
            </form>
        </div>
    );
};

const styles = {
    container: { background: '#050505', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontFamily: 'sans-serif' },
    card: { background: '#111', padding: '40px', borderRadius: '20px', border: '1px solid #222', width: '100%', maxWidth: '400px' },
    title: { textAlign: 'center', marginBottom: '30px', fontSize: '1.8rem' },
    inputGroup: { marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '8px' },
    input: { background: '#1a1a1a', border: '1px solid #333', padding: '12px', borderRadius: '10px', color: 'white', fontSize: '1rem' },
    btn: { background: '#2563eb', color: 'white', border: 'none', padding: '15px', borderRadius: '10px', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer', width: '100%', marginTop: '10px' },
    error: { color: '#ef4444', textAlign: 'center', marginBottom: '15px' },
    footer: { textAlign: 'center', marginTop: '20px', color: '#666' },
    link: { color: '#3b82f6', cursor: 'pointer' }
};

export default LoginPage;