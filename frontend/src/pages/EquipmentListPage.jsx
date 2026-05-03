import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import './EquipmentListPage.css';
import { getImageUrl } from '../utils/imageHelper';

const EquipmentListPage = () => {
    const [gear, setGear] = useState([]);
    const [types, setTypes] = useState([]);
    const [selectedType, setSelectedType] = useState('all');
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        Promise.all([
            api.get('equipment/'),
            api.get('equipment-types/')
        ]).then(([gearRes, typesRes]) => {
            setGear(gearRes.data);
            setTypes(typesRes.data);
            setLoading(false);
        }).catch(error => {
            console.error(error);
            toast.error('Не удалось загрузить снаряжение');
            setLoading(false);
        });
    }, []);

    const groupedGear = useMemo(() => {
        return gear.reduce((acc, item) => {
            const typeName = item.type;
            if (!acc[typeName]) acc[typeName] = { items: [] };
            acc[typeName].items.push(item);
            return acc;
        }, {});
    }, [gear]);

    const filteredGear = useMemo(() => {
        return selectedType === 'all' ? gear : gear.filter(item => item.type_id === selectedType);
    }, [gear, selectedType]);

    const renderCard = (item, showType = false) => (
        <div key={item.id} className="equipment-card" onClick={() => navigate(`/gear/${item.id}`)}>
            {item.equipment_detail_view_image ? (
                <img
                    src={getImageUrl(item.equipment_detail_view_image)}
                    alt={item.title}
                    className="equipment-image"
                />
            ) : (
                <div className="equipment-image" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#222' }}>
                    Нет фото
                </div>
            )}
            <div className="equipment-content">
                <h3 className="equipment-name">{item.title}</h3>
                {showType && <p className="equipment-type">{item.type}</p>}
                <div className="equipment-footer">
                    <button className="equipment-btn">Подробнее</button>
                </div>
            </div>
        </div>
    );

    if (loading) return <div className="loader">Загрузка снаряжения...</div>;

    return (
        <div className="equipment-container">
            <div className="equipment-header">
                <h1 className="equipment-title">Наше снаряжение</h1>
                <p className="equipment-subtitle">Профессиональное оборудование для подводного плавания</p>
            </div>

            <div className="equipment-filters">
                <button
                    className={`equipment-filter-btn ${selectedType === 'all' ? 'active' : ''}`}
                    onClick={() => setSelectedType('all')}
                >
                    Всё снаряжение
                </button>
                {types.map(type => (
                    <button
                        key={type.id}
                        className={`equipment-filter-btn ${selectedType === type.id ? 'active' : ''}`}
                        onClick={() => setSelectedType(type.id)}
                    >
                        {type.name}
                    </button>
                ))}
            </div>

            {selectedType !== 'all' ? (
                <div className="equipment-grid">
                    {filteredGear.map(item => renderCard(item, true))}
                </div>
            ) : (
                <div>
                    {Object.entries(groupedGear).map(([typeName, typeData]) => (
                        <div key={typeName} style={{ marginBottom: '60px' }}>
                            <h2 style={{ fontSize: '2rem', marginBottom: '24px', color: '#3b82f6' }}>
                                {typeName}
                            </h2>
                            <div className="equipment-grid">
                                {typeData.items.map(item => renderCard(item, false))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default EquipmentListPage;
