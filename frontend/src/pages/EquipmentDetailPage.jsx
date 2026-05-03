import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import './EquipmentDetailPage.css';
import { getImageUrl } from '../utils/imageHelper';

const EquipmentDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [equipment, setEquipment] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get(`equipment/${id}/`)
            .then(res => {
                setEquipment(res.data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, [id]);

    if (loading) return <div className="loader">Загрузка...</div>;
    if (!equipment) return <div className="loader">Снаряжение не найдено</div>;

    const hasStock = equipment.stock && equipment.stock.length > 0;
    const cheapestStock = hasStock
        ? equipment.stock.reduce((min, s) => parseFloat(s.rental_price) < parseFloat(min.rental_price) ? s : min)
        : null;

    return (
        <div className="equipment-detail-container">
            <button onClick={() => navigate(-1)} className="equipment-detail-btn equipment-detail-btn-secondary">
                <ArrowLeft size={20} /> Назад
            </button>

            <div className="equipment-detail-grid">
                {/* ИЗОБРАЖЕНИЕ */}
                <div className="equipment-detail-images">
                    {equipment.equipment_detail_view_image ? (
                        <img
                            src={getImageUrl(equipment.equipment_detail_view_image)}
                            alt={equipment.title}
                            className="equipment-detail-main-image"
                        />
                    ) : (
                        <div className="equipment-detail-main-image" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#222' }}>
                            Нет фото
                        </div>
                    )}
                </div>

                {/* ИНФОРМАЦИЯ */}
                <div className="equipment-detail-info">
                    <div className="equipment-detail-type">{equipment.type}</div>
                    <h1 className="equipment-detail-name">{equipment.title}</h1>
                    <p className="equipment-detail-description">{equipment.description || 'Описание отсутствует'}</p>

                    {/* ЦЕНА */}
                    {cheapestStock && (
                        <div className="equipment-detail-price-section">
                            <div className="equipment-detail-price">
                                от {Math.floor(cheapestStock.rental_price)} ₽
                            </div>
                            <div className="equipment-detail-price-label">в сутки</div>
                        </div>
                    )}

                    {/* НАЛИЧИЕ */}
                    <div className={`equipment-detail-availability ${hasStock ? '' : 'unavailable'}`}>
                        <CheckCircle className="equipment-detail-availability-icon" size={20} />
                        <span className="equipment-detail-availability-text">
                            {hasStock ? 'В наличии' : 'Нет в наличии'}
                        </span>
                    </div>

                    {/* РАЗМЕРЫ */}
                    {hasStock && (
                        <div className="equipment-detail-specs">
                            <h3 className="equipment-detail-specs-title">Доступные размеры</h3>
                            <ul className="equipment-detail-specs-list">
                                {equipment.stock.map(s => (
                                    <li key={s.id} className="equipment-detail-specs-item">
                                        <span className="equipment-detail-specs-label">Размер {s.size}:</span>
                                        <span className="equipment-detail-specs-value">{Math.floor(s.rental_price)} ₽/сутки</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* КНОПКИ */}
                    <div className="equipment-detail-actions">
                        <button
                            className="equipment-detail-btn equipment-detail-btn-primary"
                            onClick={() => navigate('/')}
                        >
                            К турам
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EquipmentDetailPage;
