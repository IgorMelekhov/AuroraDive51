import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { ShoppingCart, Package, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import './ShopPage.css';
import { getImageUrl } from '../utils/imageHelper';
import PaymentModal from '../components/PaymentModal'; // ✅ ДОБАВЛЕНО

const ShopPage = ({ user, cart, setCart }) => {
    const [items, setItems] = useState([]);
    const [status, setStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isCheckingOut, setIsCheckingOut] = useState(false); // ✅ ДОБАВЛЕНО
    const [paymentModal, setPaymentModal] = useState({ isOpen: false, order: null });
    const navigate = useNavigate();

    useEffect(() => {
        api.get('souvenirs/')
            .then(res => {
                const data = res.data.results || res.data;
                setItems(data);
                setLoading(false);
            })
            .catch(err => {
                console.error('Error loading souvenirs:', err);
                toast.error('Не удалось загрузить сувениры');
                setLoading(false);
            });
    }, []);

    const addToCart = (product) => {
        const existing = cart.find(c => c.id === product.id);
        if (existing) {
            setCart(cart.map(c => c.id === product.id ? { ...c, quantity: c.quantity + 1 } : c));
        } else {
            setCart([...cart, { ...product, quantity: 1 }]);
        }
        toast.success(`${product.title} добавлен в корзину`);
    };

    const removeFromCart = (id) => setCart(cart.filter(c => c.id !== id));

    // ✅ ОБНОВЛЁННАЯ ФУНКЦИЯ ОФОРМЛЕНИЯ
    const handleCheckout = async () => {
        // 1. Проверка авторизации
        if (!user) {
            toast.error("Войдите в аккаунт чтобы оформить заказ");
            navigate('/login');
            return;
        }

        // 2. Проверка корзины
        if (!cart || cart.length === 0) {
            toast.error('Корзина пуста!');
            return;
        }

        setIsCheckingOut(true);

        try {
        const orderData = {
            souvenirs: cart.map(c => ({ 
                souvenir_id: c.id, 
                quantity: c.quantity 
            })),
            discount_ids: []
        };
 
        const response = await api.post('orders/create/', orderData);
        
        // ✅ ДОБАВЬ ЭТИ ЛОГИ:
        console.log('🔍 FULL RESPONSE:', response);
        console.log('🔍 RESPONSE.DATA:', response.data);
        console.log('🔍 RESPONSE.DATA.ORDER:', response.data.order);
        
        const newOrder = response.data.order;
        
        console.log('🔍 NEW ORDER:', newOrder);
        console.log('🔍 ORDER ID:', newOrder?.id);
        console.log('🔍 ORDER TOTAL:', newOrder?.total_cost);
        
        setPaymentModal({
            isOpen: true,
            order: newOrder
        });
 
        toast.success('Заказ создан! Переходим к оплате...');
        
    } catch (err) {
        console.error('❌ ERROR:', err);
        console.error('❌ ERROR RESPONSE:', err.response);
        toast.error(err.response?.data?.error || 'Ошибка оформления заказа');
    } finally {
        setIsCheckingOut(false);
    }
    };

    // ✅ НОВАЯ ФУНКЦИЯ - ПОСЛЕ УСПЕШНОЙ ОПЛАТЫ
    const handlePaymentSuccess = () => {
        // Очищаем корзину
        setCart([]);
        
        // Закрываем модалку
        setPaymentModal({ isOpen: false, order: null });
        
        // Переходим в профиль где можно увидеть QR
        toast.success('Оплата успешна! QR-код доступен в личном кабинете');
        navigate('/profile');
    };

    // Умные функции для работы с разными вариантами полей API
    const getPrice = (item) => {
        const price = item.cost ?? item.price ?? item.souvenir_cost ?? 0;
        return parseFloat(price) || 0;
    };

    const getAmount = (item) => {
        const amount = item.souvenir_amount ?? item.amount ?? item.availability ?? item.stock ?? 0;
        return amount;
    };

    const getImage = (item) => {
        // Если есть одиночное поле image
        if (item.image) {
            return getImageUrl(item.image);
        }
        
        // Если есть массив images
        if (item.images && Array.isArray(item.images) && item.images.length > 0) {
            const firstImage = item.images[0];
            // Проверяем что firstImage существует и имеет url
            if (firstImage && firstImage.url) {
                return getImageUrl(firstImage.url);
            }
            // Если это просто строка
            if (typeof firstImage === 'string') {
                return getImageUrl(firstImage);
            }
        }
        
        // Если images это строка (не массив)
        if (item.images && typeof item.images === 'string') {
            return getImageUrl(item.images);
        }
        
        return null;
    };

    const totalCost = cart.reduce((sum, c) => {
        const price = getPrice(c);
        return sum + (price * c.quantity);
    }, 0);

    if (loading) return <div className="loader">Загрузка...</div>;

    return (
        <div className="shop-container">
            {/* ✅ МОДАЛКА ОПЛАТЫ */}
            <PaymentModal
                isOpen={paymentModal.isOpen}
                onClose={() => setPaymentModal({ isOpen: false, order: null })}
                item={paymentModal.order}
                type="order"
                onSuccess={handlePaymentSuccess}
            />

            <div className="shop-header">
                <h1 className="shop-title">Сувенирная лавка</h1>
                <p className="shop-subtitle">Памятные подарки из мира дайвинга</p>
            </div>

            <div style={{ display: 'flex', gap: '40px', maxWidth: '1400px', margin: '0 auto' }}>
                {/* КАТАЛОГ */}
                <div style={{ flex: 3 }}>
                    <div className="shop-grid">
                        {items.length > 0 ? items.map(item => {
                            const price = getPrice(item);
                            const amount = getAmount(item);
                            const image = getImage(item);
                            
                            return (
                                <div key={item.id} className="souvenir-card">
                                    <div onClick={() => navigate(`/souvenir/${item.id}`)} style={{ cursor: 'pointer' }}>
                                        {image ? (
                                            <img
                                                src={image}
                                                alt={item.title}
                                                className="souvenir-image"
                                            />
                                        ) : (
                                            <div className="souvenir-image" style={{ 
                                                display: 'flex', 
                                                alignItems: 'center', 
                                                justifyContent: 'center', 
                                                background: '#222',
                                                color: '#666'
                                            }}>
                                                Нет фото
                                            </div>
                                        )}
                                    </div>
                                    <div className="souvenir-content">
                                        <h3 className="souvenir-title">{item.title}</h3>
                                        <div className="souvenir-footer">
                                            <div>
                                                <div className="souvenir-price">
                                                    {price > 0 ? `${Math.floor(price)} ₽` : 'Цена не указана'}
                                                </div>
                                                {amount > 0 && (
                                                    <div style={{ fontSize: '0.75rem', color: '#10b981', marginTop: '4px' }}>
                                                        В наличии: {amount}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="souvenir-actions">
                                                <button
                                                    onClick={() => addToCart(item)}
                                                    className="souvenir-btn souvenir-btn-primary"
                                                    disabled={amount <= 0}
                                                >
                                                    {amount > 0 ? 'В корзину' : 'Нет в наличии'}
                                                </button>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => navigate(`/souvenir/${item.id}`)}
                                            className="souvenir-btn souvenir-btn-secondary"
                                            style={{ marginTop: '8px', width: '100%' }}
                                        >
                                            <Package size={16} /> Подробнее
                                        </button>
                                    </div>
                                </div>
                            );
                        }) : (
                            <div className="shop-empty">
                                <p>Сувениры не найдены</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* КОРЗИНА */}
                <div style={{
                    flex: 1,
                    background: 'var(--card-bg)',
                    padding: '24px',
                    borderRadius: 'var(--border-radius-lg)',
                    border: '1px solid var(--card-border)',
                    height: 'fit-content',
                    position: 'sticky',
                    top: '100px',
                    zIndex: 2
                }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                        <ShoppingCart size={20} /> Ваша корзина
                    </h3>
                    {cart.length === 0 ? (
                        <p style={{ color: '#888', textAlign: 'center', padding: '20px' }}>
                            Корзина пуста
                        </p>
                    ) : (
                        <>
                            {cart.map(c => {
                                const price = getPrice(c);
                                return (
                                    <div key={c.id} style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        padding: '12px 0',
                                        borderBottom: '1px solid var(--card-border)'
                                    }}>
                                        <div>
                                            <div style={{ fontWeight: 'bold' }}>{c.title}</div>
                                            <div style={{ fontSize: '0.875rem', color: '#888' }}>
                                                {c.quantity} шт. x {Math.floor(price)} ₽
                                            </div>
                                        </div>
                                        <Trash2
                                            size={16}
                                            color="#ef4444"
                                            cursor="pointer"
                                            onClick={() => removeFromCart(c.id)}
                                        />
                                    </div>
                                );
                            })}
                            <div style={{
                                marginTop: '20px',
                                fontSize: '1.25rem',
                                fontWeight: 'bold',
                                display: 'flex',
                                justifyContent: 'space-between',
                                color: 'var(--ice-blue)'
                            }}>
                                <span>Итого:</span>
                                <span>{Math.floor(totalCost)} ₽</span>
                            </div>
                            {/* ✅ ОБНОВЛЁННАЯ КНОПКА */}
                            <button
                                onClick={handleCheckout}
                                disabled={isCheckingOut}
                                style={{
                                    width: '100%',
                                    background: isCheckingOut ? '#666' : 'var(--success)',
                                    color: 'white',
                                    border: 'none',
                                    padding: '15px',
                                    borderRadius: 'var(--border-radius-sm)',
                                    marginTop: '20px',
                                    cursor: isCheckingOut ? 'not-allowed' : 'pointer',
                                    fontWeight: 'bold',
                                    fontSize: '1rem',
                                    opacity: isCheckingOut ? 0.7 : 1
                                }}
                            >
                                {isCheckingOut ? 'Создание заказа...' : 'Оформить заказ'}
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ShopPage;