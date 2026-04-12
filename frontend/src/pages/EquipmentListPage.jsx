import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const EquipmentListPage = () => {
    const [gear, setGear] = useState([]);
    const [types, setTypes] = useState([]);
    const [selectedType, setSelectedType] = useState('all');
    const navigate = useNavigate();

    useEffect(() => {
        Promise.all([
            api.get('equipment/'),
            api.get('equipment-types/')
        ]).then(([gearRes, typesRes]) => {
            setGear(gearRes.data);
            setTypes(typesRes.data);
        })
        .catch(error => {
            console.error(error);
            toast.error('Не удалось загрузить туры. Проверьте подключение'); 
            setLoading(false);
        });;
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
        <div key={item.id} style={styles.card} onClick={() => navigate(`/gear/${item.id}`)}>
            <div style={styles.imgWrapper}>
                {item.equipment_detail_view_image ? (
                    <img
                        src={`http://localhost:8000${item.equipment_detail_view_image}`}
                        alt={item.title}
                        style={styles.img}
                    />
                ) : (
                    <div style={styles.noImage}>Нет фото</div>
                )}
            </div>
            <h3>{item.title}</h3>
            {showType && <p style={{ color: '#3b82f6', fontSize: '0.9rem' }}>{item.type}</p>}
            <button style={styles.btn}>Подробнее</button>
        </div>
    );

    return (
        <div style={styles.container}>
            <h1 style={{ textAlign: 'center', marginBottom: '20px' }}>Наше снаряжение</h1>

            <div style={styles.filterBar}>
                <button
                    style={selectedType === 'all' ? styles.activeFilter : styles.filter}
                    onClick={() => setSelectedType('all')}
                >
                    Всё снаряжение
                </button>
                {types.map(type => (
                    <button
                        key={type.id}
                        style={selectedType === type.id ? styles.activeFilter : styles.filter}
                        onClick={() => setSelectedType(type.id)}
                    >
                        {type.name}
                    </button>
                ))}
            </div>

            {selectedType !== 'all' ? (
                <div style={styles.grid}>
                    {filteredGear.map(item => renderCard(item, true))}
                </div>
            ) : (
                <div>
                    {Object.entries(groupedGear).map(([typeName, typeData]) => (
                        <div key={typeName} style={styles.section}>
                            <h2 style={styles.typeHeader}>{typeName}</h2>
                            <div style={styles.grid}>
                                {typeData.items.map(item => renderCard(item, false))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const styles = {
    container: { background: '#050505', color: 'white', minHeight: '100vh', padding: '40px' },
    filterBar: { display: 'flex', gap: '10px', marginBottom: '30px', flexWrap: 'wrap', justifyContent: 'center' },
    filter: { background: '#111', color: '#888', border: '1px solid #333', padding: '10px 20px', borderRadius: '20px', cursor: 'pointer', fontSize: '0.9rem', transition: '0.3s' },
    activeFilter: { background: '#2563eb', color: 'white', border: '1px solid #2563eb', padding: '10px 20px', borderRadius: '20px', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 'bold' },
    section: { marginBottom: '50px' },
    typeHeader: { borderBottom: '2px solid #2563eb', paddingBottom: '10px', marginBottom: '20px', color: '#3b82f6', fontSize: '1.5rem' },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '20px' },
    card: { background: '#111', padding: '20px', borderRadius: '15px', border: '1px solid #222', textAlign: 'center', cursor: 'pointer', transition: 'transform 0.2s, border-color 0.2s' },
    imgWrapper: { width: '100%', height: '180px', background: '#1a1a1a', borderRadius: '10px', overflow: 'hidden', marginBottom: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    img: { width: '100%', height: '100%', objectFit: 'cover' },
    noImage: { color: '#555', fontSize: '0.9rem' },
    btn: { background: '#2563eb', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', marginTop: '10px', cursor: 'pointer', width: '100%', fontWeight: 'bold' }
};

export default EquipmentListPage;
