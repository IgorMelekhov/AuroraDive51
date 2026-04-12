import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { addToCart } from '../utils/cartLogic';

const SouvenirDetailPage = ({ cart, setCart }) => {
    const { id } = useParams();
    const [item, setItem] = useState(null);

    useEffect(() => {
        api.get(`souvenirs/${id}/`).then(res => setItem(res.data));
    }, [id]);

    if (!item) return <div style={{ color: 'white', padding: '50px' }}>Загрузка...</div>;

    return (
        <div style={styles.container}>
            <div style={styles.content}>
                <div style={styles.imageBox}>
                    {item.images && item.images.length > 0 ? (
                        <img src={`http://localhost:8000${item.images[0]}`} style={styles.img} alt={item.title} />
                    ) : (
                        <div style={{ ...styles.img, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#222', color: '#666' }}>
                            Нет фото
                        </div>
                    )}
                </div>
                <div style={styles.info}>
                    <h1>{item.title}</h1>
                    <p style={styles.price}>{Math.floor(item.price)} ₽</p>
                    <p style={styles.desc}>{item.description}</p>
                    <p style={styles.color}>Цвет: {item.color}</p>
                    <p style={styles.ageLimit}>Возрастное ограничение: {item.age_limit}+</p>
                    <p style={{ color: '#666' }}>В наличии: {item.availability} шт.</p>
                    <button
                        onClick={() => addToCart(item, cart, setCart)}
                        style={styles.addBtn}
                        disabled={item.availability <= 0}
                    >
                        {item.availability > 0 ? 'В корзину' : 'Нет в наличии'}
                    </button>
                </div>
            </div>
        </div>
    );
};

const styles = {
    container: { background: '#050505', color: 'white', minHeight: '100vh', padding: '60px 20px' },
    content: { maxWidth: '1000px', margin: '0 auto', display: 'flex', gap: '40px', flexWrap: 'wrap' },
    imageBox: { flex: 1, minWidth: '300px', background: '#111', borderRadius: '20px', overflow: 'hidden' },
    img: { width: '100%', height: '100%', objectFit: 'cover' },
    info: { flex: 1.2, minWidth: '300px' },
    price: { fontSize: '2.5rem', fontWeight: 'bold', color: '#3b82f6', margin: '20px 0' },
    addBtn: { width: '100%', background: '#2563eb', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', cursor: 'pointer' },
    desc: { fontSize: '1.1rem', lineHeight: '1.6', color: '#aaa', marginBottom: '30px' },
    buyBtn: { background: '#2563eb', color: 'white', border: 'none', padding: '15px 40px', borderRadius: '12px', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer' }
};

export default SouvenirDetailPage;