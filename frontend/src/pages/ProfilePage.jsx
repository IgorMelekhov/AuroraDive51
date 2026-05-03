import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { LogOut, Download, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import AvatarPlaceholder from '../components/AvatarPlaceholder';
import ConfirmModal from '../components/ConfirmModal';
import './ProfilePage.css';
import QRModal from '../components/QRModal';
import PaymentModal from '../components/PaymentModal';

const BASE = typeof window !== 'undefined' ? window.location.origin : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000');

const ProfilePage = () => {
    const [profile, setProfile] = useState(null);
    const [meta, setMeta] = useState({ quals: [], templates: [] });
    const [expandedId, setExpandedId] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [qrModal, setQrModal] = useState({ isOpen: false, order: null });
    const [isSaving, setIsSaving] = useState(false);
    const [isUploadingQual, setIsUploadingQual] = useState(false);
    const [isUploadingDoc, setIsUploadingDoc] = useState(false);
    const [deletingQualId, setDeletingQualId] = useState(null);
    const [deletingDocId, setDeletingDocId] = useState(null);
    const [deletingOrderId, setDeletingOrderId] = useState(null);
    const [paymentModal, setPaymentModal] = useState({ isOpen: false, item: null, type: null });
    const [editData, setEditData] = useState({});
    const [qualForm, setQualForm] = useState({ id: '', file: null });
    const [docForm, setDocForm] = useState({ id: '', date: '', file: null });

    const [confirmModal, setConfirmModal] = useState({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: () => { }
    });
    const getStatusColor = (status) => {
        const colors = {
            'на проверке': '#FFA500',
            'ожидает оплаты': '#3B82F6',
            'отклонено': '#EF4444',
            'оплачено': '#10B981',
            'завершено': '#6B7280',
            'отменено': '#9CA3AF',
            'подтверждено': '#10B981',
            'ожидает': '#FFA500',
        };
        return colors[status] || '#888';
    };
    const getStatusIcon = (status) => {
        const icons = {
            'на проверке': '🕐',
            'ожидает оплаты': '💳',
            'отклонено': '❌',
            'оплачено': '✅',
            'завершено': '🎉',
            'отменено': '🚫',
            'подтверждено': '✅',
            'ожидает': '🕐',
        };
        return icons[status] || '📋';
    };
    const handleBookingPaymentSuccess = () => {
        setPaymentModal({ isOpen: false, item: null, type: null });
        toast.success('Бронирование оплачено!');
        refreshProfile();
    };
    const refreshProfile = useCallback(async () => {
        try {
            const p = await api.get('profile/full/');
            setProfile(p.data);

            const fullName = p.data.user_info.full_name || '';
            const parts = fullName.trim().split(/\s+/);

            setEditData({
                name: parts[1] || '',
                surname: parts[0] || '',
                patronymic: parts[2] || '',
                email: p.data.user_info.email || '',
                phone_number: p.data.user_info.phone || '',
                birth_date: p.data.user_info.birth_date || ''
            });
        } catch (err) {
            toast.error('Ошибка загрузки профиля');
        }
    }, []);

    const loadAll = useCallback(async () => {
        try {
            const [p, t, q] = await Promise.all([
                api.get('profile/full/'),
                api.get('document-templates/'),
                api.get('qualifications/')
            ]);
            setProfile(p.data);
            setMeta({ templates: t.data, quals: q.data });

            const fullName = p.data.user_info.full_name || '';
            const parts = fullName.trim().split(/\s+/);

            setEditData({
                name: parts[1] || '',
                surname: parts[0] || '',
                patronymic: parts[2] || '',
                email: p.data.user_info.email || '',
                phone_number: p.data.user_info.phone || '',
                birth_date: p.data.user_info.birth_date || ''
            });
        } catch (err) {
            toast.error('Ошибка загрузки данных');
        }
    }, []);

    const validateFile = (file) => {
        const maxSize = 5 * 1024 * 1024;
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

    useEffect(() => { loadAll(); }, [loadAll]);

    const deleteQualification = (qualId, qualName) => {
        setConfirmModal({
            isOpen: true,
            title: 'Удалить сертификат?',
            message: `Вы действительно хотите удалить сертификат "${qualName}"? Это действие нельзя отменить.`,
            onConfirm: async () => {
                setDeletingQualId(qualId);

                try {
                    await api.delete(`qualification/${qualId}/delete/`);

                    setProfile(prev => ({
                        ...prev,
                        qualifications: prev.qualifications.filter(q => q.qualification_id !== qualId)
                    }));

                    toast.success('Сертификат удален');
                } catch (err) {
                    toast.error(err.response?.data?.error || 'Ошибка удаления');
                } finally {
                    setDeletingQualId(null);
                }
            }
        });
    };

    // ⚡ УДАЛЕНИЕ ДОКУМЕНТА С LOADING
    const deleteDocument = (docId, docTitle) => {
        setConfirmModal({
            isOpen: true,
            title: 'Удалить документ?',
            message: `Вы действительно хотите удалить документ "${docTitle}"? Это действие нельзя отменить.`,
            onConfirm: async () => {
                setDeletingDocId(docId);

                try {
                    await api.delete(`document/${docId}/delete/`);

                    setProfile(prev => ({
                        ...prev,
                        documents: prev.documents.filter(d => d.id !== docId)
                    }));

                    toast.success('Документ удален');
                } catch (err) {
                    toast.error(err.response?.data?.error || 'Ошибка удаления');
                } finally {
                    setDeletingDocId(null);
                }
            }
        });
    };

    const cancelOrder = (orderId, orderNum) => {
        setConfirmModal({
            isOpen: true,
            title: 'Отменить заказ?',
            message: `Вы действительно хотите отменить заказ #${orderNum}? Товары вернутся на склад.`,
            onConfirm: async () => {
                setDeletingOrderId(orderId);
                try {
                    await api.post(`order/${orderId}/cancel/`);
                    setProfile(prev => ({
                        ...prev,
                        orders: prev.orders.map(o =>
                            o.id === orderId ? { ...o, order_status: 'отменен' } : o
                        )
                    }));
                    toast.success('Заказ отменён');
                } catch (err) {
                    toast.error(err.response?.data?.error || 'Ошибка отмены');
                } finally {
                    setDeletingOrderId(null);
                }
            }
        });
    };

    // ⚡ ЗАГРУЗКА СЕРТИФИКАТА С LOADING
    const uploadQual = async (e) => {
        e.preventDefault();

        if (isUploadingQual) return;
        if (!validateFile(qualForm.file)) return;

        setIsUploadingQual(true);

        const fd = new FormData();
        fd.append('file', qualForm.file);
        fd.append('qualification_id', qualForm.id);

        try {
            await api.post('upload-qualification/', fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const selectedQual = meta.quals.find(q => q.id === parseInt(qualForm.id));

            if (selectedQual) {
                const newQual = {
                    qualification_id: Date.now(),
                    name: selectedQual.name,
                    status: 'На проверке',
                    file: URL.createObjectURL(qualForm.file)
                };

                setProfile(prev => ({
                    ...prev,
                    qualifications: [...prev.qualifications, newQual]
                }));
            }

            toast.success("Сертификат загружен!");
            setQualForm({ id: '', file: null });

            const fileInput = document.querySelector('input[name="qual-file"]');
            if (fileInput) fileInput.value = '';

        } catch (err) {
            toast.error(err.response?.data?.error || "Ошибка загрузки");
        } finally {
            setIsUploadingQual(false);
        }
    };

    // ⚡ ЗАГРУЗКА ДОКУМЕНТА С LOADING
    const uploadDoc = async (e) => {
        e.preventDefault();

        if (isUploadingDoc) return;
        if (!validateFile(docForm.file)) return;

        setIsUploadingDoc(true);

        const fd = new FormData();
        fd.append('file', docForm.file);
        fd.append('template_id', docForm.id);
        fd.append('expiry_date', docForm.date);

        try {
            await api.post('profile/upload-doc/', fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const selectedTemplate = meta.templates.find(t => t.id === parseInt(docForm.id));

            if (selectedTemplate) {
                const newDoc = {
                    id: Date.now(),
                    title: selectedTemplate.title,
                    expiry: docForm.date,
                    file: URL.createObjectURL(docForm.file)
                };

                setProfile(prev => ({
                    ...prev,
                    documents: [...prev.documents, newDoc]
                }));
            }

            toast.success("Документ добавлен!");
            setDocForm({ id: '', date: '', file: null });

            const fileInput = document.querySelector('input[name="doc-file"]');
            if (fileInput) fileInput.value = '';

        } catch (err) {
            toast.error(err.response?.data?.error || "Ошибка загрузки");
        } finally {
            setIsUploadingDoc(false);
        }
    };

    // ⚡ СОХРАНЕНИЕ ПРОФИЛЯ
    const saveProfile = async () => {
        if (isSaving) return;

        setIsSaving(true);

        const fd = new FormData();
        Object.entries(editData).forEach(([k, v]) => {
            if (v !== null && v !== undefined && v !== '') {
                fd.append(k, v);
            }
        });

        if (editData.avatarFile) {
            fd.append('avatar', editData.avatarFile);
        }

        try {
            await api.post('profile/update/', fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            setProfile(prev => ({
                ...prev,
                user_info: {
                    ...prev.user_info,
                    full_name: `${editData.surname} ${editData.name} ${editData.patronymic}`.trim(),
                    email: editData.email,
                    phone: editData.phone_number,
                    birth_date: editData.birth_date,
                }
            }));

            setIsEditing(false);
            toast.success('Профиль обновлен');
        } catch (err) {
            toast.error(err.response?.data?.error || "Ошибка сохранения");
        } finally {
            setIsSaving(false);
        }
    };

    if (!profile) return <div className="loader">Загрузка...</div>;

    const hasAvatar = profile.user_info.avatar &&
        profile.user_info.avatar !== '/media/avatars/default.png' &&
        profile.user_info.avatar !== '';

    const fields = [
        { id: 'name', label: 'Имя', type: 'text' },
        { id: 'surname', label: 'Фамилия', type: 'text' },
        { id: 'patronymic', label: 'Отчество', type: 'text' },
        { id: 'email', label: 'Email', type: 'email' },
        { id: 'phone_number', label: 'Телефон', type: 'tel' },
        { id: 'birth_date', label: 'Дата рождения', type: 'date' },
    ];

    return (
        <div className="profile-container">
            <ConfirmModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
                onConfirm={confirmModal.onConfirm}
                title={confirmModal.title}
                message={confirmModal.message}
            />

            {/* ПРОФИЛЬ */}
            <div className="profile-card">
                <div className="profile-header">
                    {hasAvatar ? (
                        <img
                            src={`${BASE}${profile.user_info.avatar}`}
                            className="profile-avatar"
                            alt="avatar"
                        />
                    ) : (
                        <AvatarPlaceholder
                            user={profile.user_info}
                            size={80}
                        />
                    )}
                    <div className="profile-info">
                        <h2 className="profile-name">{profile.user_info.full_name}</h2>
                    </div>
                </div>

                {!isEditing ? (
                    <div>
                        <p className="profile-meta">
                            <b>Email:</b> {profile.user_info.email} |
                            <b> Тел:</b> {profile.user_info.phone} |
                            <b> Дата рождения:</b> {profile.user_info.birth_date}
                        </p>
                        <div className="profile-actions">
                            <button onClick={() => {
                                const fullName = profile.user_info.full_name || '';
                                const parts = fullName.trim().split(/\s+/);

                                setEditData({
                                    name: parts[1] || '',
                                    surname: parts[0] || '',
                                    patronymic: parts[2] || '',
                                    email: profile.user_info.email || '',
                                    phone_number: profile.user_info.phone || '',
                                    birth_date: profile.user_info.birth_date || ''
                                });
                                setIsEditing(true);
                            }} className="profile-btn profile-btn-save">
                                Изменить
                            </button>
                            <button
                                onClick={() => api.post('logout/').then(() => window.location.href = '/login')}
                                className="profile-btn profile-btn-cancel"
                            >
                                <LogOut size={14} /> Выйти
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="profile-form">
                        {fields.map(f => (
                            <div key={f.id} className="profile-form-group">
                                <label className="profile-form-label">
                                    {f.label}
                                </label>
                                <input
                                    className="profile-form-input"
                                    type={f.type}
                                    value={editData[f.id] || ''}
                                    onChange={e => setEditData({ ...editData, [f.id]: e.target.value })}
                                    disabled={isSaving}
                                />
                            </div>
                        ))}

                        <div className="profile-form-group">
                            <label className="profile-form-label">Новый аватар:</label>
                            <input
                                className="profile-form-input"
                                type="file"
                                accept="image/*"
                                onChange={e => {
                                    const file = e.target.files[0];
                                    if (file && validateFile(file)) {
                                        setEditData({ ...editData, avatarFile: file });
                                    }
                                }}
                                disabled={isSaving}
                            />
                            {editData.avatarFile && (
                                <p style={{ fontSize: '0.85rem', color: '#888', marginTop: '4px' }}>
                                    Выбрано: {editData.avatarFile.name}
                                </p>
                            )}
                        </div>

                        <div className="profile-actions">
                            <button
                                onClick={saveProfile}
                                className="profile-btn profile-btn-save"
                                disabled={isSaving}
                            >
                                {isSaving ? 'Сохранение...' : 'Сохранить'}
                            </button>
                            <button
                                onClick={() => setIsEditing(false)}
                                className="profile-btn profile-btn-cancel"
                                disabled={isSaving}
                            >
                                Отмена
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* СЕРТИФИКАТЫ И ДОКУМЕНТЫ */}
            <div className="profile-grid">
                {/* СЕРТИФИКАТЫ */}
                <div className="profile-card">
                    <h3>Мои сертификаты</h3>
                    {profile.qualifications.length > 0 ? (
                        <div className="profile-list">
                            {profile.qualifications.map(q => (
                                <div key={q.qualification_id} className="profile-list-item">
                                    <div className="profile-list-item-info">
                                        <b>{q.name}</b>:
                                        <span className={`profile-badge ${q.status === 'Подтверждён' ? 'verified' : 'pending'}`}>
                                            {q.status}
                                        </span>
                                    </div>
                                    <div className="profile-list-item-actions">
                                        <a
                                            href={`${BASE}${q.file}`}
                                            download
                                            className="profile-icon-btn"
                                            title="Скачать"
                                        >
                                            <Download size={16} />
                                        </a>
                                        <button
                                            onClick={() => deleteQualification(q.qualification_id, q.name)}
                                            className="profile-icon-btn danger"
                                            title="Удалить"
                                            disabled={deletingQualId === q.qualification_id}
                                            style={{
                                                opacity: deletingQualId === q.qualification_id ? 0.5 : 1,
                                                cursor: deletingQualId === q.qualification_id ? 'not-allowed' : 'pointer'
                                            }}
                                        >
                                            {deletingQualId === q.qualification_id ? '...' : <Trash2 size={16} />}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="profile-empty">Сертификаты не загружены</p>
                    )}

                    <form onSubmit={uploadQual} className="profile-upload-form">
                        <select
                            onChange={e => setQualForm({ ...qualForm, id: e.target.value })}
                            className="profile-upload-select"
                            value={qualForm.id}
                            required
                            disabled={isUploadingQual}
                        >
                            <option value="">Выберите тип сертификата...</option>
                            {meta.quals.map(q => <option key={q.id} value={q.id}>{q.name}</option>)}
                        </select>
                        <input
                            type="file"
                            name="qual-file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={e => {
                                const file = e.target.files[0];
                                if (file && validateFile(file)) {
                                    setQualForm({ ...qualForm, file });
                                }
                            }}
                            className="profile-form-input"
                            required
                            disabled={isUploadingQual}
                        />
                        <button
                            type="submit"
                            className="profile-upload-btn"
                            disabled={isUploadingQual}
                        >
                            {isUploadingQual ? 'Загрузка...' : 'Загрузить'}
                        </button>
                    </form>
                </div>

                {/* ДОКУМЕНТЫ */}
                <div className="profile-card">
                    <h3>Архив (Страховки)</h3>
                    {profile.documents.length > 0 ? (
                        <div className="profile-list">
                            {profile.documents.map(d => (
                                <div key={d.id} className="profile-list-item">
                                    <div className="profile-list-item-info">
                                        {d.title} (до {d.expiry})
                                    </div>
                                    <div className="profile-list-item-actions">
                                        <a
                                            href={`${BASE}${d.file}`}
                                            download
                                            className="profile-icon-btn"
                                            title="Скачать"
                                        >
                                            <Download size={16} />
                                        </a>
                                        <button
                                            onClick={() => deleteDocument(d.id, d.title)}
                                            className="profile-icon-btn danger"
                                            title="Удалить"
                                            disabled={deletingDocId === d.id}
                                            style={{
                                                opacity: deletingDocId === d.id ? 0.5 : 1,
                                                cursor: deletingDocId === d.id ? 'not-allowed' : 'pointer'
                                            }}
                                        >
                                            {deletingDocId === d.id ? '...' : <Trash2 size={16} />}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="profile-empty">Документы не загружены</p>
                    )}

                    <form onSubmit={uploadDoc} className="profile-upload-form">
                        <select
                            onChange={e => setDocForm({ ...docForm, id: e.target.value })}
                            className="profile-upload-select"
                            value={docForm.id}
                            required
                            disabled={isUploadingDoc}
                        >
                            <option value="">Выберите тип документа...</option>
                            {meta.templates.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
                        </select>
                        <input
                            type="date"
                            onChange={e => setDocForm({ ...docForm, date: e.target.value })}
                            className="profile-form-input"
                            value={docForm.date}
                            required
                            disabled={isUploadingDoc}
                        />
                        <input
                            type="file"
                            name="doc-file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={e => {
                                const file = e.target.files[0];
                                if (file && validateFile(file)) {
                                    setDocForm({ ...docForm, file });
                                }
                            }}
                            className="profile-form-input"
                            required
                            disabled={isUploadingDoc}
                        />
                        <button
                            type="submit"
                            className="profile-upload-btn"
                            disabled={isUploadingDoc}
                        >
                            {isUploadingDoc ? 'Загрузка...' : 'В архив'}
                        </button>
                    </form>
                </div>
            </div>

            {/* БРОНИРОВАНИЯ */}
            <div className="profile-bookings">
                <h2>Мои бронирования</h2>

                {/* ✅ МОДАЛКА ОПЛАТЫ */}
                <PaymentModal
                    isOpen={paymentModal.isOpen}
                    onClose={() => setPaymentModal({ isOpen: false, item: null, type: null })}
                    item={paymentModal.item}
                    type={paymentModal.type}
                    onSuccess={handleBookingPaymentSuccess}
                />

                {profile.bookings.length > 0 ? (
                    profile.bookings.map(b => (
                        <div key={b.id} className="profile-booking-card">
                            <div className="profile-booking-header">
                                <div>
                                    <h4
                                        onClick={() => setExpandedId(expandedId === b.id ? null : b.id)}
                                        className="profile-booking-title"
                                        style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
                                    >
                                        {expandedId === b.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                        {b.title} — {b.date}
                                    </h4>

                                    {/* ✅ СТАТУС С ЦВЕТОМ И ИКОНКОЙ */}
                                    <div style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        marginTop: '8px',
                                        padding: '4px 12px',
                                        borderRadius: '12px',
                                        background: `${getStatusColor(b.status)}15`,
                                        border: `1px solid ${getStatusColor(b.status)}40`,
                                        fontSize: '0.9rem',
                                        fontWeight: '600',
                                        color: getStatusColor(b.status)
                                    }}>
                                        <span>{getStatusIcon(b.status)}</span>
                                        <span>{b.status}</span>
                                    </div>
                                </div>

                                {/* ✅ КНОПКИ В ЗАВИСИМОСТИ ОТ СТАТУСА */}
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {/* Кнопка ОПЛАТИТЬ - только для "ожидает оплаты" */}
                                    {b.status === 'ожидает оплаты' && (
                                        <button
                                            onClick={() => setPaymentModal({
                                                isOpen: true,
                                                item: b,
                                                type: 'booking'
                                            })}
                                            className="profile-btn profile-btn-save"
                                            style={{
                                                background: '#3B82F6',
                                                fontSize: '0.9rem',
                                                padding: '8px 16px'
                                            }}
                                        >
                                            💳 Оплатить
                                        </button>
                                    )}

                                    {/* Кнопка ОТМЕНИТЬ - для активных статусов */}
                                    {!['завершено', 'отменено', 'отклонено'].includes(b.status) && (
                                        <button
                                            onClick={async () => {
                                                try {
                                                    await api.post(`booking/${b.id}/cancel/`, {});
                                                    setProfile(prev => ({
                                                        ...prev,
                                                        bookings: prev.bookings.filter(booking => booking.id !== b.id)
                                                    }));
                                                    toast.success('Бронирование отменено');
                                                } catch (err) {
                                                    toast.error(err.response?.data?.error || 'Ошибка отмены');
                                                }
                                            }}
                                            className="profile-btn profile-btn-cancel"
                                            style={{ fontSize: '0.9rem', padding: '8px 16px' }}
                                        >
                                            Отменить
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* ✅ РАСКРЫВАЕМЫЕ ДЕТАЛИ */}
                            {expandedId === b.id && (
                                <div className="profile-booking-details">
                                    <p><strong>Цена:</strong> {b.total_price} ₽</p>
                                    <p><strong>Состав:</strong> {b.composition}</p>

                                    {/* ✅ СРОК ОПЛАТЫ для "ожидает оплаты" */}
                                    {b.status === 'ожидает оплаты' && b.payment_deadline && (
                                        <p style={{
                                            color: '#3B82F6',
                                            fontWeight: '600',
                                            marginTop: '8px'
                                        }}>
                                            ⏰ Оплатить до: {new Date(b.payment_deadline).toLocaleString('ru-RU')}
                                        </p>
                                    )}

                                    {/* ✅ ПРИЧИНА ОТКЛОНЕНИЯ для "отклонено" */}
                                    {b.status === 'отклонено' && b.rejection_reason && (
                                        <div style={{
                                            marginTop: '12px',
                                            padding: '12px',
                                            background: 'rgba(239, 68, 68, 0.1)',
                                            border: '1px solid rgba(239, 68, 68, 0.3)',
                                            borderRadius: '8px'
                                        }}>
                                            <p style={{
                                                color: '#EF4444',
                                                fontWeight: '600',
                                                marginBottom: '4px'
                                            }}>
                                                Причина отклонения:
                                            </p>
                                            <p style={{ color: '#FCA5A5' }}>
                                                {b.rejection_reason}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))
                ) : (
                    <p className="profile-empty">У вас пока нет бронирований</p>
                )}
            </div>

            {/* ЗАКАЗЫ */}
            <div className="profile-bookings">
                <h2>Мои заказы</h2>

                <QRModal
                    isOpen={qrModal.isOpen}
                    onClose={() => setQrModal({ isOpen: false, order: null })}
                    order={qrModal.order}
                />

                {profile.orders?.length > 0 ? (
                    profile.orders.map(order => (
                        <div key={order.id} className="profile-order-card">
                            <div className="profile-order-header">
                                <h4>Заказ #{order.id} — {order.order_status}</h4>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                {order.order_status === 'Оплачен' && (
                                    <button
                                        onClick={() => setQrModal({ isOpen: true, order })}
                                        className="profile-btn profile-btn-save"
                                        style={{ fontSize: '0.9rem', padding: '8px 16px' }}
                                    >
                                        📱 Показать QR
                                    </button>
                                )}
                                {!['выдан', 'отменен'].includes(order.order_status) && (
                                    <button
                                        onClick={() => cancelOrder(order.id, order.id)}
                                        className="profile-btn profile-btn-cancel"
                                        disabled={deletingOrderId === order.id}
                                        style={{ fontSize: '0.9rem', padding: '8px 16px' }}
                                    >
                                        {deletingOrderId === order.id ? '...' : 'Отменить'}
                                    </button>
                                )}
                                </div>
                            </div>
                            <p>Сумма: {order.total_cost} ₽</p>
                            <ul className="profile-order-items">
                                {order.order_details?.map(detail => (
                                    <li key={detail.souvenir.id}>
                                        {detail.souvenir.title} x {detail.souvenir_count}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))
                ) : (
                    <p className="profile-empty">У вас пока нет заказов</p>
                )}
            </div>
        </div>
    );
};
export default ProfilePage;