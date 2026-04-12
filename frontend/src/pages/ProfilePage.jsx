import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { LogOut, Download, ChevronDown, ChevronUp } from 'lucide-react';

const BASE = 'http://localhost:8000';

const ProfilePage = () => {
    const [profile, setProfile] = useState(null);
    const [meta, setMeta] = useState({ quals: [], templates: [] });
    const [expandedId, setExpandedId] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editData, setEditData] = useState({});
    const [qualForm, setQualForm] = useState({ id: '', file: null });
    const [docForm, setDocForm] = useState({ id: '', date: '', file: null });

    const refresh = useCallback(async () => {
        const [p, t, q] = await Promise.all([
            api.get('profile/full/'),
            api.get('document-templates/'),
            api.get('qualifications/')
        ]);
        setProfile(p.data);
        setMeta({ templates: t.data, quals: q.data });
        setEditData({ ...p.data.user_info, phone_number: p.data.user_info.phone });
    }, []);

    const validateFile = (file) => {
        const maxSize = 5 * 1024 * 1024; // 5MB
        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];

        if (file.size > maxSize) {
            toast.error('Файл слишком большой! Максимум 5MB');
            return false;
        }

        if (!allowedTypes.includes(file.type)) {
            toast.error('Неверный формат файла! Допустимы: PDF, JPG, PNG');
            return false;
        }

        return true;
    };

    useEffect(() => { refresh(); }, [refresh]);

    const handleAction = async (url, data, isFile = false) => {
        try {
            const config = isFile ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
            await api.post(url, data, config);
            await refresh();
            return true;
        } catch (err) { toast.error("Ошибка выполнения"); return false; }
    };

    const uploadQual = (e) => {
        e.preventDefault();
        const fd = new FormData();
        fd.append('file', qualForm.file);
        fd.append('qualification_id', qualForm.id);
        if (handleAction('upload-qualification/', fd, true)) toast.success("Отправлено!");
    };

    const uploadDoc = (e) => {
        e.preventDefault();
        const fd = new FormData();
        fd.append('file', docForm.file);
        fd.append('template_id', docForm.id);
        fd.append('expiry_date', docForm.date);
        if (handleAction('profile/upload-doc/', fd, true)) toast.success("В архиве!");
    };

    const saveProfile = () => {
        const fd = new FormData();
        Object.entries(editData).forEach(([k, v]) => fd.append(k, v));
        if (editData.avatarFile) fd.append('avatar', editData.avatarFile);
        if (handleAction('profile/update/', fd, true)) setIsEditing(false);
    };

    if (!profile) return <div style={st.loader}>Загрузка...</div>;
    const fields = [
        { id: 'name', label: 'Имя', type: 'text' },
        { id: 'surname', label: 'Фамилия', type: 'text' },
        { id: 'patronymic', label: 'Отчество', type: 'text' },
        { id: 'email', label: 'Email', type: 'email' },
        { id: 'phone_number', label: 'Телефон', type: 'tel' },
        { id: 'birth_date', label: 'Дата рождения', type: 'date' },
    ];
    return (
        <div style={st.container}>

            <div style={st.card}>
                <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                    <img src={`${BASE}${profile.user_info.avatar}`} style={st.avatar} alt="ava" />
                    <h2>{profile.user_info.full_name}</h2>
                </div>

                {!isEditing ? (
                    <div style={{ marginTop: '20px' }}>
                        <p><b>Email:</b> {profile.user_info.email} | <b>Тел:</b> {profile.user_info.phone} | <b>Дата рождения:</b> {profile.user_info.birth_date}</p>
                        <div style={st.btnRow}>
                            <button onClick={() => setIsEditing(true)} style={st.saveBtn}>Изменить</button>
                            <button onClick={() => api.post('logout/').then(() => window.location.href = '/login')} style={st.cancelBtn}><LogOut size={14} /> Выйти</button>
                        </div>
                    </div>
                ) : (
                    <div style={st.uploadGrid}>
                        {fields.map(f => (
                            <div key={f.id} style={{ display: 'flex', flexDirection: 'column' }}>
                                <label style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>{f.label}</label>
                                <input type={f.type} value={editData[f.id] || ''} onChange={e => setEditData({ ...editData, [f.id]: e.target.value })} style={st.input} />
                            </div>
                        ))}

                        <div style={{ gridColumn: '1 / span 2' }}>
                            <label style={{ fontSize: '12px', color: '#888' }}>Новый аватар:</label>
                            <input type="file" onChange={e => {const file = e.target.files[0]; if (validateFile(file)){setEditData({ ...editData, avatarFile: e.target.files[0] })}}} style={st.input} />
                        </div>
                        <button onClick={saveProfile} style={st.saveBtn}>Сохранить</button>
                        <button onClick={() => setIsEditing(false)} style={st.cancelBtn}>Отмена</button>
                    </div>
                )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div style={st.card}>
                    <h3>Сертификаты</h3>
                    {profile.qualifications.map(q => <div key={q.id} style={st.item}><b>{q.name}</b>: {q.status}</div>)}
                    <form onSubmit={uploadQual} style={{ marginTop: '15px' }}>
                        <select onChange={e => setQualForm({ ...qualForm, id: e.target.value })} style={st.input} required>
                            <option value="">Тип сертификата...</option>
                            {meta.quals.map(q => <option key={q.id} value={q.id}>{q.name}</option>)}
                        </select>
                        <input type="file" onChange={e => {const file = e.target.files[0]; if (validateFile(file)){setQualForm({ ...qualForm, file: e.target.files[0] })}}} style={st.input} required />
                        <button type="submit" style={st.saveBtn}>Загрузить</button>
                    </form>
                </div>

                <div style={st.card}>
                    <h3>Архив (Страховки)</h3>
                    {profile.documents.map(d => <div key={d.id} style={st.item}>{d.title} (до {d.expiry}) <a href={`${BASE}${d.file}`}><Download size={14} /></a></div>)}
                    <form onSubmit={uploadDoc} style={{ marginTop: '15px' }}>
                        <select onChange={e => setDocForm({ ...docForm, id: e.target.value })} style={st.input} required>
                            <option value="">Тип документа...</option>
                            {meta.templates.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
                        </select>
                        <input type="date" onChange={e => setDocForm({ ...docForm, date: e.target.value })} style={st.input} required />
                        <input type="file" onChange={e => {const file = e.target.files[0]; if (validateFile(file)){setDocForm({ ...docForm, file: e.target.files[0] })}}} style={st.input} required />
                        <button type="submit" style={st.saveBtn}>В архив</button>
                    </form>
                </div>
            </div>

            <div style={{ marginTop: '30px' }}>
                <h2>Мои бронирования</h2>
                {profile.bookings.map(b => (
                    <div key={b.id} style={st.booking}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <h4 onClick={() => setExpandedId(expandedId === b.id ? null : b.id)} style={{ cursor: 'pointer' }}>
                                {expandedId === b.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />} {b.title} — {b.date}
                            </h4>
                            <button onClick={() => handleAction(`booking/${b.id}/cancel/`, {})} style={st.cancelBtn}>Отменить</button>
                        </div>
                        {expandedId === b.id && (
                            <div style={{ padding: '15px', background: '#000', borderRadius: '8px', marginTop: '10px' }}>
                                <p>Цена: {b.total_price} ₽ | Состав: {b.composition}</p>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <div style={{ marginTop: '30px' }}>
                <h2>Мои заказы</h2>
                {profile.orders?.map(order => (
                    <div key={order.id} style={st.booking}>
                        <div>
                            <h4>Заказ #{order.id} — {order.order_status}</h4>
                            <p>Сумма: {order.total_cost} ₽</p>
                            <ul>
                                {order.order_details?.map(detail => (
                                    <li key={detail.souvenir.id}>
                                        {detail.souvenir.title} x {detail.souvenir_count}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const st = {
    container: { background: '#050505', color: 'white', minHeight: '100vh', padding: '30px', fontFamily: 'system-ui' },
    card: { background: '#111', padding: '20px', borderRadius: '12px', border: '1px solid #222', marginBottom: '20px' },
    avatar: { width: '80px', height: '80px', borderRadius: '50%', border: '2px solid #2563eb', objectFit: 'cover' },
    input: { background: '#1a1a1a', color: 'white', border: '1px solid #333', padding: '8px', borderRadius: '6px', width: '100%', marginBottom: '10px' },
    saveBtn: { background: '#2563eb', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' },
    cancelBtn: { background: 'transparent', border: '1px solid #ef4444', color: '#ef4444', padding: '8px 15px', borderRadius: '6px', cursor: 'pointer' },
    item: { padding: '8px 0', borderBottom: '1px solid #222', fontSize: '14px', display: 'flex', justifyContent: 'space-between' },
    booking: { background: '#111', padding: '15px', borderRadius: '12px', marginBottom: '10px', border: '1px solid #222' },
    btnRow: { display: 'flex', gap: '10px', marginTop: '15px' },
    uploadGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' },
    loader: { color: 'white', textAlign: 'center', marginTop: '100px' }
};

export default ProfilePage;