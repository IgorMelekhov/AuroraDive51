import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { ArrowLeft, ShoppingCart, Minus, Plus } from 'lucide-react';
import './SouvenirDetailPage.css';
import { getImageUrl } from '../utils/imageHelper';

const SouvenirDetailPage = ({ cart, setCart }) => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [souvenir, setSouvenir] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get(`souvenirs/${id}/`)
            .then(res => {
                setSouvenir(res.data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                toast.error('Не удалось загрузить товар');
                setLoading(false);
            });
    }, [id]);

    const addToCart = () => {
        const existing = cart.find(item => item.id === souvenir.id);
        if (existing) {
            setCart(cart.map(item =>
                item.id === souvenir.id
                    ? { ...item, quantity: item.quantity + quantity }
                    : item
            ));
        } else {
            setCart([...cart, { ...souvenir, quantity }]);
        }
        toast.success(`${souvenir.title} добавлен в корзину`);
    };

    if (loading) return <div className="loader">Загрузка...</div>;
    if (!souvenir) return <div className="loader">Товар не найден</div>;

    // Умные функции для работы с разными вариантами полей API
    const getPrice = () => {
        const price = souvenir.cost ?? souvenir.price ?? souvenir.souvenir_cost ?? 0;
        return parseFloat(price) || 0;
    };

    const getAmount = () => {
        const amount = souvenir.souvenir_amount ?? souvenir.amount ?? souvenir.availability ?? souvenir.stock ?? 0;
        return amount;
    };

    const getImage = () => {
    // Оборачиваем ВСЁ в getImageUrl!
    if (souvenir.image) return getImageUrl(souvenir.image);
    
    if (souvenir.images && Array.isArray(souvenir.images) && souvenir.images.length > 0) {
        const firstImage = souvenir.images[0];
        if (firstImage && firstImage.url) return getImageUrl(firstImage.url);
        if (typeof firstImage === 'string') return getImageUrl(firstImage);
    }
    
    if (souvenir.images && typeof souvenir.images === 'string') {
        return getImageUrl(souvenir.images);
    }
    
    return null;
};

    const price = getPrice();
    const amount = getAmount();
    const inStock = amount > 0;
    const lowStock = amount > 0 && amount <= 5;
    const image = getImage();

    return (
        <div className="souvenir-detail-container">
            <button onClick={() => navigate(-1)} className="souvenir-detail-btn souvenir-detail-btn-secondary">
                <ArrowLeft size={20} /> Назад
            </button>

            <div className="souvenir-detail-grid">
                {/* ИЗОБРАЖЕНИЕ */}
                <div className="souvenir-detail-image-section">
                    {image ? (
                        <img
                            src={image}
                            alt={souvenir.title}
                            className="souvenir-detail-image"
                        />
                    ) : (
                        <div className="souvenir-detail-image" style={{ 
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

                {/* ИНФОРМАЦИЯ */}
                <div className="souvenir-detail-info">
                    <h1 className="souvenir-detail-title">{souvenir.title}</h1>
                    <p className="souvenir-detail-description">
                        {souvenir.description || 'Описание отсутствует'}
                    </p>

                    {/* ЦЕНА */}
                    <div className="souvenir-detail-price-section">
                        <div className="souvenir-detail-price">
                            {price > 0 ? `${Math.floor(price)} ₽` : 'Цена не указана'}
                        </div>
                    </div>

                    {/* НАЛИЧИЕ */}
                    <div className={`souvenir-detail-stock ${
                        !inStock ? 'out-of-stock' :
                        lowStock ? 'low-stock' :
                        'in-stock'
                    }`}>
                        {!inStock && '❌ Нет в наличии'}
                        {inStock && !lowStock && `✓ В наличии (${amount} шт)`}
                        {lowStock && `⚠️ Осталось мало (${amount} шт)`}
                    </div>

                    {/* КОЛИЧЕСТВО */}
                    {inStock && (
                        <div className="souvenir-detail-quantity">
                            <label className="souvenir-detail-quantity-label">Количество:</label>
                            <div className="souvenir-detail-quantity-controls">
                                <button
                                    className="souvenir-detail-quantity-btn"
                                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                >
                                    <Minus size={16} />
                                </button>
                                <span className="souvenir-detail-quantity-value">{quantity}</span>
                                <button
                                    className="souvenir-detail-quantity-btn"
                                    onClick={() => setQuantity(Math.min(amount, quantity + 1))}
                                >
                                    <Plus size={16} />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* КНОПКИ */}
                    <div className="souvenir-detail-actions">
                        <button
                            className="souvenir-detail-btn souvenir-detail-btn-primary"
                            onClick={addToCart}
                            disabled={!inStock}
                        >
                            <ShoppingCart size={20} /> Добавить в корзину
                        </button>
                        <button
                            className="souvenir-detail-btn souvenir-detail-btn-secondary"
                            onClick={() => navigate('/shop')}
                        >
                            К магазину
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SouvenirDetailPage;
