import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { getImageUrl } from '../utils/imageHelper';

const ActivityDetailPage = () => {
    const { id } = useParams(); 
    const navigate = useNavigate();

    const [activity, setActivity] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        api.get(`activities/${id}/`)
            .then(response => {
                setActivity(response.data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Ошибка загрузки:", err);
                setError("Мероприятие не найдено");
                setLoading(false);
            });
    }, [id]); 

    if (loading) return <div style={styles.loader}>Погружаемся в детали...</div>;
    if (error) return <div style={styles.error}>{error} <button onClick={() => navigate('/')}>Назад</button></div>;

    return (
        <div style={styles.container}>
            <button onClick={() => navigate(-1)} style={styles.backBtn}>← Назад</button>

            <div style={styles.mainInfo}>
                <div style={styles.imageSection}>
                    {activity.images.length > 0 ? (
                        <img src={getImageUrl(activity.images[0].url)} alt={activity.title} style={styles.mainImage} />
                    ) : (
                        <div style={styles.noImage}>Нет фото</div>
                    )}
                </div>

                <div style={styles.textSection}>
                    <h1 style={styles.title}>{activity.title}</h1>
                    <div style={styles.typeBadge}>
                        {activity.type === 'tour' ? '🧊 ТУР' : '🎓 КУРС'}
                    </div>
                    <p style={styles.suitable}><b>Подходит для:</b> {activity.suitable_for}</p>
                    <p style={styles.price}>Стоимость: {Math.floor(activity.price)} ₽</p>

                    <button
                        style={styles.bookBtn}
                        onClick={() => navigate(`/booking/${id}`)}
                    >
                        Забронировать
                    </button>
                </div>
            </div>

            <div style={styles.descriptionBlock}>
                <h2>Описание</h2>
                <p>{activity.description}</p>
            </div>

            <div style={styles.grid}>
                <div style={styles.infoCard}>
                    <h3>Детали</h3>
                    {activity.type === 'tour' ? (
                        <p>Длительность: {activity.details.duration_including_the_trip} ч.</p>
                    ) : (
                        <p>Квалификация: {activity.details.awarded_qualification_name}</p>
                    )}
                    <p>Мест всего: {activity.max_people_count}</p>
                    <p>Даты: {activity.start_date} — {activity.end_date}</p>
                </div>

                {activity.dive_sites.length > 0 && (
                    <div style={styles.infoCard}>
                        <h3>Места погружения</h3>
                        <ul>
                            {activity.dive_sites.map(site => (
                                <li key={site.id}>{site.name} (глубина: {site.max_depth}м)</li>
                            ))}
                        </ul>
                    </div>
                )}

                {activity.required_documents.length > 0 && (
                    <div style={styles.infoCard}>
                        <h3>Необходимые документы</h3>
                        <ul>
                            {activity.required_documents.map(doc => (
                                <li key={doc.id}>{doc.title}</li>
                            ))}
                        </ul>
                    </div>
                )}
                <div style={styles.infoCard}>
                    <h3>Требуемая квалификация</h3>
                    {activity.required_qualifications.length > 0 ? (
                        <ul>
                            {activity.required_qualifications.map(q => (
                                <li key={q.id} style={{ color: '#f59e0b', fontWeight: 'bold' }}>
                                    🏅 {q.name} (до {q.depth} метров)
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p style={{ color: '#10b981' }}>Подходит для новичков (без сертификата)</p>
                    )}
                </div>
            </div>
        </div>
    );
};

const styles = {
    container: { background: '#050505', color: 'white', minHeight: '100vh', padding: '40px', fontFamily: 'sans-serif' },
    backBtn: { background: 'none', color: '#3b82f6', border: 'none', cursor: 'pointer', marginBottom: '20px', fontSize: '1rem' },
    mainInfo: { display: 'flex', gap: '40px', marginBottom: '40px', flexWrap: 'wrap' },
    imageSection: { flex: '1', minWidth: '300px' },
    mainImage: { width: '100%', borderRadius: '15px', boxShadow: '0 0 20px rgba(59, 130, 246, 0.2)' },
    textSection: { flex: '1', minWidth: '300px', display: 'flex', flexDirection: 'column', justifyContent: 'center' },
    title: { fontSize: '2.5rem', margin: '0 0 10px 0' },
    typeBadge: { background: '#1a1a1a', padding: '5px 15px', borderRadius: '20px', width: 'fit-content', marginBottom: '20px', border: '1px solid #333' },
    suitable: { color: '#aaa', fontSize: '1.1rem' },
    price: { fontSize: '2rem', fontWeight: 'bold', margin: '20px 0', color: '#3b82f6' },
    bookBtn: { background: '#2563eb', color: 'white', border: 'none', padding: '15px 30px', borderRadius: '10px', fontSize: '1.2rem', cursor: 'pointer', fontWeight: 'bold' },
    descriptionBlock: { marginBottom: '40px', borderTop: '1px solid #222', paddingTop: '20px' },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' },
    infoCard: { background: '#111', padding: '20px', borderRadius: '15px', border: '1px solid #222' },
    loader: { background: '#050505', color: 'white', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    error: { color: 'red', textAlign: 'center', paddingTop: '100px' }
};

export default ActivityDetailPage;