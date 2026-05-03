import React, { useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import './QRModal.css';

const QRModal = ({ isOpen, onClose, order }) => {
    const canvasRef = useRef(null);

    useEffect(() => {
        if (isOpen && order && canvasRef.current) {
            // Формируем данные для QR
            const orderData = {
                order_id: order.id,
                status: order.order_status,
                total: order.total_cost.toString(),
                items: order.order_details?.map(detail => ({
                    name: detail.souvenir.title,
                    qty: detail.souvenir_count
                })) || []
            };

            const qrData = JSON.stringify(orderData, null, 2);

            // Генерируем QR на canvas
            QRCode.toCanvas(canvasRef.current, qrData, {
                width: 300,
                margin: 2,
                color: {
                    dark: '#000000',
                    light: '#FFFFFF'
                }
            }, (error) => {
                if (error) console.error('QR generation error:', error);
            });
        }
    }, [isOpen, order]);

    if (!isOpen || !order) return null;

    return (
        <div className="qr-modal-overlay" onClick={onClose}>
            <div className="qr-modal" onClick={e => e.stopPropagation()}>
                <button className="qr-modal-close" onClick={onClose}>×</button>
                
                <h2 className="qr-modal-title">QR-код заказа #{order.id}</h2>
                
                <div className="qr-modal-content">
                    <div className="qr-code-container">
                        <canvas ref={canvasRef} />
                    </div>
                    
                    <div className="qr-order-info">
                        <p><strong>Статус:</strong> {order.order_status}</p>
                        <p><strong>Сумма:</strong> {order.total_cost} ₽</p>
                        <p><strong>Состав:</strong></p>
                        <ul className="qr-items-list">
                            {order.order_details?.map(detail => (
                                <li key={detail.souvenir.id}>
                                    {detail.souvenir.title} × {detail.souvenir_count}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
                
                <p className="qr-instruction">
                    📱 Покажите этот QR-код в офисе для получения заказа
                </p>
            </div>
        </div>
    );
};

export default QRModal;