import React, { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import './PaymentModal.css';

const PaymentModal = ({ isOpen, onClose, item, type, onSuccess }) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [cardData, setCardData] = useState({
        number: '',
        expiry: '',
        cvv: '',
        name: ''
    });

    const formatCardNumber = (value) => {
        const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
        const matches = v.match(/\d{4,16}/g);
        const match = (matches && matches[0]) || '';
        const parts = [];

        for (let i = 0, len = match.length; i < len; i += 4) {
            parts.push(match.substring(i, i + 4));
        }

        if (parts.length) {
            return parts.join(' ');
        } else {
            return value;
        }
    };

    const formatExpiry = (value) => {
        const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
        if (v.length >= 2) {
            return v.slice(0, 2) + '/' + v.slice(2, 4);
        }
        return v;
    };

    const handleCardNumberChange = (e) => {
        const formatted = formatCardNumber(e.target.value);
        if (formatted.replace(/\s/g, '').length <= 16) {
            setCardData({ ...cardData, number: formatted });
        }
    };

    const handleExpiryChange = (e) => {
        const formatted = formatExpiry(e.target.value);
        if (formatted.replace('/', '').length <= 4) {
            setCardData({ ...cardData, expiry: formatted });
        }
    };

    const handleCvvChange = (e) => {
        const value = e.target.value.replace(/[^0-9]/gi, '');
        if (value.length <= 3) {
            setCardData({ ...cardData, cvv: value });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (isProcessing) return;
        
        setIsProcessing(true);

        try {
            const response = await api.post('payment/simulate/', {
                type: type,
                id: item?.id,
                card_number: cardData.number.replace(/\s/g, ''),
                expiry: cardData.expiry,
                cvv: cardData.cvv,
                name: cardData.name
            });

            if (response.data.success) {
                toast.success(response.data.message);
                setCardData({ number: '', expiry: '', cvv: '', name: '' });
                if (onSuccess) onSuccess();
                onClose();
            } else {
                toast.error(response.data.error || 'Ошибка оплаты');
            }
        } catch (err) {
            toast.error(err.response?.data?.error || 'Ошибка обработки платежа');
        } finally {
            setIsProcessing(false);
        }
    };

    // ✅ УПРОЩЁННАЯ ПРОВЕРКА
    if (!isOpen) return null;

    // ✅ БЕЗОПАСНОЕ ПОЛУЧЕНИЕ СУММЫ
    const amount = item 
        ? (type === 'order' 
            ? (item.total_cost || item.order_total || item.total || 0)
            : (item.total_price || item.price || 0))
        : 0;


    return (
        <div className="payment-modal-overlay" onClick={onClose}>
            <div className="payment-modal" onClick={e => e.stopPropagation()}>
                <button className="payment-modal-close" onClick={onClose}>×</button>
                
                <div className="payment-header">
                    <h2 className="payment-title">Оплата {type === 'order' ? 'заказа' : 'бронирования'}</h2>
                    <div className="payment-amount">{amount} ₽</div>
                </div>

                <div className="payment-test-info">
                    <p><strong>🧪 Тестовый режим</strong></p>
                    <p>Используйте тестовые карты:</p>
                    <ul>
                        <li><code>4242 4242 4242 4242</code> - успешная оплата ✅</li>
                        <li><code>4000 0000 0000 0002</code> - карта отклонена ❌</li>
                        <li><code>4000 0000 0000 9995</code> - недостаточно средств 💸</li>
                    </ul>
                    <p style={{fontSize: '0.85rem', color: '#888', marginTop: '8px'}}>
                        Срок и CVV - любые
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="payment-form">
                    <div className="payment-field">
                        <label className="payment-label">Номер карты</label>
                        <input
                            type="text"
                            className="payment-input"
                            placeholder="0000 0000 0000 0000"
                            value={cardData.number}
                            onChange={handleCardNumberChange}
                            required
                            disabled={isProcessing}
                        />
                    </div>

                    <div className="payment-row">
                        <div className="payment-field">
                            <label className="payment-label">Срок действия</label>
                            <input
                                type="text"
                                className="payment-input"
                                placeholder="MM/YY"
                                value={cardData.expiry}
                                onChange={handleExpiryChange}
                                required
                                disabled={isProcessing}
                            />
                        </div>

                        <div className="payment-field">
                            <label className="payment-label">CVV</label>
                            <input
                                type="text"
                                className="payment-input"
                                placeholder="123"
                                value={cardData.cvv}
                                onChange={handleCvvChange}
                                required
                                disabled={isProcessing}
                            />
                        </div>
                    </div>

                    <div className="payment-field">
                        <label className="payment-label">Имя держателя</label>
                        <input
                            type="text"
                            className="payment-input"
                            placeholder="IVAN IVANOV"
                            value={cardData.name}
                            onChange={e => setCardData({ ...cardData, name: e.target.value.toUpperCase() })}
                            required
                            disabled={isProcessing}
                        />
                    </div>

                    <button 
                        type="submit" 
                        className="payment-btn"
                        disabled={isProcessing}
                    >
                        {isProcessing ? (
                            <>
                                <span className="payment-spinner"></span>
                                Обработка...
                            </>
                        ) : (
                            `Оплатить ${amount} ₽`
                        )}
                    </button>
                </form>

                <div className="payment-security">
                    🔒 Защищенное соединение (симуляция)
                </div>
            </div>
        </div>
    );
};

export default PaymentModal;