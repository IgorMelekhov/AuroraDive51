import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { ShoppingCart, Package, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const ShopPage = ({ user, cart, setCart }) => {
    const [items, setItems] = useState([]);
    const [status, setStatus] = useState(null);

    useEffect(() => {
        api.get('souvenirs/').then(res => setItems(res.data.results || res.data))
        .catch(err => {
            console.error('Error loading souvenirs:', err);
            toast.error('Не удалось загрузить сувениры. Проверьте подключение');
        });
    }, []);

    const addToCart = (product) => {
        const existing = cart.find(c => c.id === product.id);
        if (existing) {
            setCart(cart.map(c => c.id === product.id ? { ...c, quantity: c.quantity + 1 } : c));
        } else {
            setCart([...cart, { ...product, quantity: 1 }]);
        }
    };

    const removeFromCart = (id) => setCart(cart.filter(c => c.id !== id));

    const handleCheckout = async () => {
        if (!user) {
            toast.error("Только залогиненные пользователи могут покупать сувениры!");
            return;
        }

        try {
            const orderData = {
                souvenirs: cart.map(c => ({ souvenir_id: c.id, quantity: c.quantity })),
                discount_ids: []
            };

            await api.post('orders/create/', orderData);
            setStatus('Заказ успешно оформлен! Ждем вас в центре.');
            setCart([]);
        } catch (err) {
            setStatus('Ошибка при заказе. Проверьте остатки на складе.');
        }
    };

    const totalCost = cart.reduce((sum, c) => sum + (c.price * c.quantity), 0);

    return (
        <div style={styles.container}>
            <div style={styles.shopLayout}>
                <div style={styles.catalog}>
                    <h1>Сувенирная лавка</h1>
                    <div style={styles.grid}>
                        {items.map(item => (
                            <div key={item.id} style={styles.productCard}>
                                <div style={styles.imgWrap}>
                                    {item.images && item.images.length > 0 ? (
                                        <img src={`http://localhost:8000${item.images[0]}`} style={styles.img} alt={item.title} />
                                    ) : (
                                        <div style={styles.noImage}>Нет фото</div>
                                    )}
                                </div>
                                <h3>{item.title}</h3>
                                <p style={styles.price}>{Math.floor(item.price)} ₽</p>
                                <button
                                    onClick={() => addToCart(item)}
                                    style={styles.addBtn}
                                    disabled={item.availability <= 0}
                                >
                                    {item.availability > 0 ? 'В корзину' : 'Нет в наличии'}
                                </button>
                                <button onClick={() => window.location.href = `/souvenir/${item.id}`} style={{ ...styles.addBtn, marginTop: '10px', background: '#3b82f6' }}>
                                    <Package size={16} /> Подробнее
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                <div style={styles.cartSide}>
                    <h3><ShoppingCart size={20} /> Ваша корзина</h3>
                    {cart.length === 0 ? <p style={{ color: '#555' }}>Пусто :(</p> : (
                        <>
                            {cart.map(c => (
                                <div key={c.id} style={styles.cartItem}>
                                    <div>
                                        <div style={{ fontWeight: 'bold' }}>{c.title}</div>
                                        <div style={{ fontSize: '0.8rem', color: '#888' }}>{c.quantity} шт. x {c.price} ₽</div>
                                    </div>
                                    <Trash2 size={16} color="red" cursor="pointer" onClick={() => removeFromCart(c.id)} />
                                </div>
                            ))}
                            <div style={styles.total}>
                                <span>Итого:</span>
                                <span>{totalCost} ₽</span>
                            </div>
                            <button onClick={handleCheckout} style={styles.orderBtn}>Оформить заказ</button>
                        </>
                    )}
                    {status && <div style={styles.status}>{status}</div>}
                </div>
            </div>
        </div>
    );
};

const styles = {
    container: { background: '#050505', color: 'white', minHeight: '100vh', padding: '40px' },
    shopLayout: { display: 'flex', gap: '40px', maxWidth: '1200px', margin: '0 auto' },
    catalog: { flex: 3 },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px', marginTop: '30px' },
    productCard: { background: '#111', padding: '15px', borderRadius: '15px', border: '1px solid #222', textAlign: 'center' },
    imgWrap: { height: '150px', background: '#1a1a1a', borderRadius: '10px', overflow: 'hidden', marginBottom: '10px' },
    img: { width: '100%', height: '100%', objectFit: 'cover' },
    price: { fontSize: '1.2rem', fontWeight: 'bold', color: '#3b82f6', margin: '10px 0' },
    addBtn: { width: '100%', background: '#2563eb', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', cursor: 'pointer' },
    cartSide: { flex: 1, background: '#111', padding: '20px', borderRadius: '20px', border: '1px solid #333', height: 'fit-content', position: 'sticky', top: '100px' },
    cartItem: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #222' },
    total: { marginTop: '20px', fontSize: '1.2rem', fontWeight: 'bold', display: 'flex', justifyContent: 'space-between' },
    orderBtn: { width: '100%', background: '#10b981', color: 'white', border: 'none', padding: '15px', borderRadius: '10px', marginTop: '20px', cursor: 'pointer', fontWeight: 'bold' },
    status: { marginTop: '15px', color: '#10b981', fontSize: '0.9rem', textAlign: 'center' }
};

export default ShopPage;