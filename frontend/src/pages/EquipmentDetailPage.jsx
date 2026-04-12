import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const EquipmentDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [item, setItem] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get(`equipment/${id}/`)
            .then(res => setItem(res.data))
            .catch(err => console.error('Error loading equipment:', err))
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) return <div style={styles.loading}>Загрузка...</div>;
    if (!item) return <div style={styles.loading}>Оборудование не найдено</div>;

    return (
        <div style={styles.container}>
            <button onClick={() => navigate(-1)} style={styles.backBtn}>← Назад</button>

            <div style={styles.content}>
                {item.equipment_detail_view_image && (
                    <div style={styles.imageBox}>
                        <img
                            src={`http://localhost:8000${item.equipment_detail_view_image}`}
                            alt={item.title}
                            style={styles.mainImage}
                        />
                    </div>
                )}

                <h1>{item.title}</h1>
                <p style={styles.type}>{item.type}</p>
                <p style={styles.desc}>{item.description}</p>

                <h3 style={styles.tableTitle}>Таблица размеров и стоимость аренды</h3>
                <table style={styles.table}>
                    <thead>
                        <tr>
                            <th style={styles.th}>Размер</th>
                            <th style={styles.th}>Параметры</th>
                            <th style={styles.th}>Цена/сутки</th>
                            <th style={styles.th}>Залог</th>
                        </tr>
                    </thead>
                    <tbody>
                        {item.stock.map(s => (
                            <tr key={s.id} style={styles.tr}>
                                <td style={styles.tdSize}>{s.size}</td>
                                <td style={styles.td}>
                                    {s.measurements.map((m, i) => (
                                        <div key={i} style={styles.measurement}>
                                            {m.name}: {m.min}-{m.max} {m.unit}
                                        </div>
                                    ))}
                                </td>
                                <td style={styles.td}>{Math.floor(s.rental_price)} ₽</td>
                                <td style={styles.td}>{Math.floor(s.deposit)} ₽</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const styles = {
    container: { background: '#050505', color: 'white', minHeight: '100vh', padding: '40px' },
    loading: { color: 'white', textAlign: 'center', marginTop: '100px' },
    backBtn: { background: 'none', color: '#3b82f6', border: 'none', cursor: 'pointer', marginBottom: '20px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '5px' },
    content: { maxWidth: '800px', margin: '0 auto' },
    imageBox: { width: '100%', maxWidth: '600px', height: '400px', background: '#111', borderRadius: '20px', overflow: 'hidden', marginBottom: '30px', border: '1px solid #222' },
    mainImage: { width: '100%', height: '100%', objectFit: 'cover' },
    type: { color: '#3b82f6', fontWeight: 'bold', fontSize: '1.2rem', marginBottom: '10px' },
    desc: { color: '#aaa', lineHeight: '1.6', marginTop: '20px' },
    tableTitle: { marginTop: '40px' },
    table: { width: '100%', borderCollapse: 'collapse', marginTop: '20px', background: '#111', borderRadius: '10px', overflow: 'hidden' },
    th: { padding: '15px', textAlign: 'left', background: '#222', color: 'white', fontWeight: 'bold' },
    tr: { borderBottom: '1px solid #333' },
    td: { padding: '15px', color: '#ccc' },
    tdSize: { padding: '15px', fontWeight: 'bold', color: '#3b82f6', fontSize: '1.1rem' },
    measurement: { fontSize: '0.8rem', marginBottom: '5px' }
};

export default EquipmentDetailPage;
