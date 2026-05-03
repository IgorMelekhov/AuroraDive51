import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { Minus, Plus, X, Download, CheckCircle, AlertCircle } from 'lucide-react';
import './BookingPage.css';

const BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const BookingPage = ({ user }) => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [activity, setActivity] = useState(null);
    const [meta, setMeta] = useState({ equipment: [], discounts: [] });
    const [profile, setProfile] = useState(null);

    const [booking, setBooking] = useState({
        date: '', time: '10:00', people: 1, agreed: false
    });

    const [guest, setGuest] = useState({ guest_name: '', guest_email: '', guest_phone: '' });
    const [selectedEquip, setSelectedEquip] = useState([]);
    const [selectedDiscounts, setSelectedDiscounts] = useState([]);

    const [files, setFiles] = useState({ guest: [], discount: [], legal: [] });
    const [status, setStatus] = useState(null);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        Promise.all([
            api.get(`activities/${id}/`),
            api.get('equipment/'),
            api.get('discount/'),
            user ? api.get('profile/full/') : Promise.resolve({ data: null })
        ]).then(([act, eq, disc, prof]) => {
            setActivity(act.data);
            setMeta({ equipment: eq.data, discounts: disc.data });
            if (prof.data) setProfile(prof.data);
        }).catch(err => {
            console.error("Ошибка загрузки", err);
            toast.error('Ошибка загрузки данных');
        });
    }, [id, user]);

    const totals = useMemo(() => {
        if (!activity) return { base: 0, equip: 0, total: 0, final: 0 };

        const base = parseFloat(activity.price) * booking.people;
        const equip = activity.type === 'tour'
            ? selectedEquip.reduce((sum, i) => sum + parseFloat(i.price || 0), 0)
            : 0;
        const discPercent = Math.min(
            meta.discounts.filter(d => selectedDiscounts.includes(d.id)).reduce((s, d) => s + d.percent, 0),
            100
        );
        const total = base + equip;
        return { base, equip, total, final: total * (1 - discPercent / 100) };
    }, [activity, booking.people, selectedEquip, selectedDiscounts, meta.discounts]);

    const addEquip = async (type) => {
        const availableEquip = meta.equipment.filter(e => e.type === type);
        if (availableEquip.length === 0) {
            toast.error(`Снаряжение типа "${type}" не найдено`);
            return;
        }

        const firstBrand = availableEquip[0];

        try {
            const res = await api.get(`equipment/${firstBrand.id}/`);
            const stock = res.data.stock[0];

            setSelectedEquip(prev => [...prev, {
                tempId: Math.random(),
                type,
                equipId: firstBrand.id,
                stock_id: stock.id,
                title: firstBrand.title,
                price: parseFloat(stock.rental_price),
                availableStocks: res.data.stock
            }]);
        } catch (err) {
            console.error(err);
            toast.error('Ошибка загрузки снаряжения');
        }
    };

    const handleBrandChange = async (tempId, newEquipId) => {
        try {
            const res = await api.get(`equipment/${newEquipId}/`);
            const firstStock = res.data.stock[0];

            setSelectedEquip(prev => prev.map(item => item.tempId === tempId ? {
                ...item,
                equipId: Number(newEquipId),
                title: res.data.title,
                stock_id: firstStock.id,
                price: parseFloat(firstStock.rental_price),
                availableStocks: res.data.stock
            } : item));
        } catch (err) {
            console.error(err);
            toast.error('Ошибка смены бренда');
        }
    };

    const validateFile = (file) => {
        const maxSize = 5 * 1024 * 1024;
        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];

        if (file.size > maxSize) {
            toast.error('Файл слишком большой! Максимум 5MB');
            return false;
        }
        if (!allowedTypes.includes(file.type)) {
            toast.error('Неверный формат! Допустимы: PDF, JPG, PNG');
            return false;
        }
        return true;
    };

    const validateBooking = () => {
        const newErrors = {};

        // Проверка даты
        if (!booking.date) {
            newErrors.date = 'Выберите дату погружения';
        }

        // Проверка данных гостя
        if (!user) {
            if (!guest.guest_name) newErrors.guest_name = 'Укажите ФИО';
            if (!guest.guest_email) newErrors.guest_email = 'Укажите email';
            if (!guest.guest_phone) newErrors.guest_phone = 'Укажите телефон';
        }

        // Проверка обязательных документов
        if (activity?.required_documents) {
            activity.required_documents.forEach(doc => {
                const hasInProfile = user && profile?.documents?.some(d => d.title === doc.title);
                const isUploaded = files.legal.some(f => f.docId === doc.id);
                
                if (!hasInProfile && !isUploaded) {
                    newErrors[`doc_${doc.id}`] = `Загрузите ${doc.title}`;
                }
            });
        }

        // Проверка скидочных документов
        if (selectedDiscounts.length > 0 && files.discount.length === 0) {
            newErrors.discount = 'Загрузите документы для скидки';
        }

        // Проверка согласия
        if (!booking.agreed) {
            newErrors.agreed = 'Необходимо согласие с правилами';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleConfirm = async () => {
        // Валидация
        if (!validateBooking()) {
            toast.error('Заполните все обязательные поля');
            return;
        }

        setStatus('Оформляем погружение...');
        setErrors({});

        const fd = new FormData();

        // ИСПРАВЛЕНИЕ: Удаляем дубликаты по stock_id
        const uniqueEquipment = selectedEquip.reduce((acc, item) => {
            const existing = acc.find(e => e.stock_id === item.stock_id);
            if (!existing) {
                acc.push(item);
            }
            return acc;
        }, []);

        const payload = {
            activity_id: parseInt(id),
            booking_for_date: `${booking.date}T${booking.time}:00Z`,
            number_of_people: parseInt(booking.people), // Явно INT
            rented_equipment: uniqueEquipment.map(e => ({
                stock_id: parseInt(e.stock_id),
                quantity: 1 // INT
            })),
            discount_ids: selectedDiscounts.map(id => parseInt(id)), // Массив INT
            ...(!user && {
                guest_name: String(guest.guest_name || ''),
                guest_email: String(guest.guest_email || ''),
                guest_phone: String(guest.guest_phone || '')
            })
        };

        console.log('=== ОТЛАДКА PAYLOAD ===');
        console.log('Payload:', payload);
        console.log('Типы данных:');
        console.log('  activity_id:', typeof payload.activity_id, '=', payload.activity_id);
        console.log('  number_of_people:', typeof payload.number_of_people, '=', payload.number_of_people);
        console.log('  rented_equipment:', payload.rented_equipment);
        console.log('  discount_ids:', payload.discount_ids);
        console.log('=======================');

        fd.append('data', JSON.stringify(payload));

        files.guest.forEach((f, i) => fd.append(`guest_doc_${i}`, f));
        files.discount.forEach((f, i) => fd.append(`discount_doc_${i}`, f));
        files.legal.forEach(item => fd.append(`legal_doc_${item.docId}`, item.file));

        try {
            const res = await api.post('booking/create/', fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            setStatus(`Успешно! Номер брони: ${res.data.id}`);
            toast.success('Бронирование оформлено!');
            setTimeout(() => navigate(user ? '/profile' : '/'), 3000);
        } catch (err) {
            console.error("Ошибка:", err.response?.data);
            
            const errorMsg = err.response?.data?.error || "Ошибка бронирования";
            toast.error(errorMsg);
            
            // Парсим ошибки с бэкенда
            if (err.response?.data?.errors) {
                setErrors(err.response.data.errors);
            }
            
            setStatus(null);
        }
    };

    if (!activity) return <div className="loader">Загрузка...</div>;

    const groupedEq = meta.equipment.reduce((acc, e) => {
        (acc[e.type] = acc[e.type] || []).push(e);
        return acc;
    }, {});

    const necessaryTypes = activity.necessary_gear_types || [];

    return (
        <div className="booking-container">
            <div className="booking-card">
                <h1 className="booking-title">{activity.title}</h1>
                <p className="booking-subtitle">Оформление бронирования</p>

                {/* СЧЕТЧИК */}
                <div className="booking-section">
                    <div className="booking-counter">
                        <button
                            className="booking-counter-btn"
                            onClick={() => setBooking({ ...booking, people: Math.max(1, booking.people - 1) })}
                        >
                            <Minus size={20} />
                        </button>
                        <span className="booking-counter-value">{booking.people}</span>
                        <button
                            className="booking-counter-btn"
                            onClick={() => setBooking({ ...booking, people: booking.people + 1 })}
                        >
                            <Plus size={20} />
                        </button>
                    </div>
                </div>

                {/* ДАТА И ВРЕМЯ */}
                <div className="booking-section">
                    <label className="booking-date-label">Дата погружения:</label>
                    <input
                        type="date"
                        className={`booking-date-input ${errors.date ? 'error' : ''}`}
                        value={booking.date}
                        onChange={e => {
                            setBooking({ ...booking, date: e.target.value });
                            setErrors({ ...errors, date: null });
                        }}
                    />
                    {errors.date && (
                        <div className="booking-error">
                            <AlertCircle size={14} /> {errors.date}
                        </div>
                    )}
                    <div className="booking-time-buttons">
                        <button
                            className={`booking-time-btn ${booking.time === '10:00' ? 'active' : ''}`}
                            onClick={() => setBooking({ ...booking, time: '10:00' })}
                        >
                            День (10:00)
                        </button>
                        <button
                            className={`booking-time-btn ${booking.time === '15:00' ? 'active' : ''}`}
                            onClick={() => setBooking({ ...booking, time: '15:00' })}
                        >
                            Вечер (15:00)
                        </button>
                    </div>
                </div>

                {/* ГОСТЬ */}
                {!user && (
                    <div className="booking-section">
                        <h4>Ваши данные</h4>
                        <div>
                            <input
                                className={`booking-date-input ${errors.guest_name ? 'error' : ''}`}
                                placeholder="ФИО"
                                value={guest.guest_name}
                                onChange={e => {
                                    setGuest({ ...guest, guest_name: e.target.value });
                                    setErrors({ ...errors, guest_name: null });
                                }}
                            />
                            {errors.guest_name && (
                                <div className="booking-error">
                                    <AlertCircle size={14} /> {errors.guest_name}
                                </div>
                            )}
                        </div>
                        <div>
                            <input
                                type="email"
                                className={`booking-date-input ${errors.guest_email ? 'error' : ''}`}
                                placeholder="Email"
                                value={guest.guest_email}
                                onChange={e => {
                                    setGuest({ ...guest, guest_email: e.target.value });
                                    setErrors({ ...errors, guest_email: null });
                                }}
                            />
                            {errors.guest_email && (
                                <div className="booking-error">
                                    <AlertCircle size={14} /> {errors.guest_email}
                                </div>
                            )}
                        </div>
                        <div>
                            <input
                                className={`booking-date-input ${errors.guest_phone ? 'error' : ''}`}
                                placeholder="Телефон"
                                value={guest.guest_phone}
                                onChange={e => {
                                    setGuest({ ...guest, guest_phone: e.target.value });
                                    setErrors({ ...errors, guest_phone: null });
                                }}
                            />
                            {errors.guest_phone && (
                                <div className="booking-error">
                                    <AlertCircle size={14} /> {errors.guest_phone}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* СНАРЯЖЕНИЕ */}
                {activity.type === 'tour' ? (
                    <div className="booking-equipment-section">
                        <h4>Аренда снаряжения</h4>
                        <div className="booking-equipment-buttons">
                            {necessaryTypes.map(type => (
                                <button
                                    key={type}
                                    className="booking-add-btn"
                                    onClick={() => addEquip(type)}
                                >
                                    <Plus size={16} /> {type}
                                </button>
                            ))}
                        </div>

                        <div style={{ marginTop: '16px' }}>
                            {selectedEquip.map(item => (
                                <div key={item.tempId} style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    background: '#000',
                                    padding: '12px',
                                    borderRadius: '12px',
                                    marginBottom: '12px'
                                }}>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ marginBottom: '8px' }}>
                                            <strong>{item.type}</strong>
                                        </div>
                                        <select
                                            value={item.equipId}
                                            onChange={e => handleBrandChange(item.tempId, e.target.value)}
                                            className="booking-date-input"
                                            style={{ marginBottom: '8px' }}
                                        >
                                            {groupedEq[item.type]?.map(b => (
                                                <option key={b.id} value={b.id}>{b.title}</option>
                                            ))}
                                        </select>

                                        <select
                                            value={item.stock_id}
                                            onChange={(e) => {
                                                const s = item.availableStocks.find(stk => stk.id === Number(e.target.value));
                                                setSelectedEquip(selectedEquip.map(row => row.tempId === item.tempId ?
                                                    { ...row, stock_id: s.id, price: parseFloat(s.rental_price) } : row));
                                            }}
                                            className="booking-date-input"
                                        >
                                            {item.availableStocks.map(s => (
                                                <option key={s.id} value={s.id}>
                                                    {s.size} ({Math.floor(s.rental_price)} ₽)
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <X
                                        color="#ef4444"
                                        size={20}
                                        cursor="pointer"
                                        onClick={() => setSelectedEquip(selectedEquip.filter(i => i.tempId !== item.tempId))}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="booking-section">
                        <div className="booking-discount-item">
                            <CheckCircle className="booking-discount-icon" size={20} />
                            <div>
                                <h4 style={{ margin: 0, color: 'var(--success)' }}>Снаряжение включено</h4>
                                <p style={{ margin: '5px 0 0 0', fontSize: '0.875rem', color: '#888' }}>
                                    Для учебных курсов всё снаряжение включено.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* СКИДКИ */}
                <div className="booking-discounts">
                    <h4>Доступные скидки</h4>
                    {meta.discounts.map(d => (
                        <label key={d.id} style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '12px' }}>
                            <input
                                type="checkbox"
                                onChange={e => {
                                    if (e.target.checked) setSelectedDiscounts([...selectedDiscounts, d.id]);
                                    else setSelectedDiscounts(selectedDiscounts.filter(did => did !== d.id));
                                }}
                            />
                            <span>{d.percent}% — {d.reasons_for_the_discount}</span>
                        </label>
                    ))}
                    {selectedDiscounts.length > 0 && (
                        <div>
                            <input
                                type="file"
                                className="booking-date-input"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={e => {
                                    const file = e.target.files[0];
                                    if (file && validateFile(file)) {
                                        setFiles({ ...files, discount: [file] });
                                        setErrors({ ...errors, discount: null });
                                    } else {
                                        e.target.value = '';
                                    }
                                }}
                            />
                            {errors.discount && (
                                <div className="booking-error">
                                    <AlertCircle size={14} /> {errors.discount}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* ФОРМЫ */}
                <div className="booking-forms-section">
                    <h4>Необходимые формы</h4>
                    {activity.required_documents?.map(doc => {
                        const hasInProfile = user && profile?.documents?.some(d => d.title === doc.title);
                        const isSelected = files.legal.find(f => f.docId === doc.id);
                        const errorKey = `doc_${doc.id}`;

                        return (
                            <div key={doc.id}>
                                <div className="booking-form-item">
                                    <div>
                                        <div>{doc.title}</div>
                                        <a href={`${BASE}${doc.template_url}`} download className="booking-form-link">
                                            <Download size={14} /> Скачать бланк
                                        </a>
                                    </div>
                                    {hasInProfile ? (
                                        <CheckCircle className="booking-form-status" size={20} />
                                    ) : (
                                        <label className={`booking-add-btn ${errors[errorKey] ? 'error' : ''}`}>
                                            <input 
                                                accept=".pdf,.jpg,.jpeg,.png"
                                                type="file"
                                                hidden
                                                onChange={e => {
                                                    const file = e.target.files[0];
                                                    if (file && validateFile(file)) {
                                                        setFiles({
                                                            ...files,
                                                            legal: [...files.legal, { docId: doc.id, file }]
                                                        });
                                                        setErrors({ ...errors, [errorKey]: null });
                                                    } else {
                                                        e.target.value = '';
                                                    }
                                                }}
                                            />
                                            {isSelected ? `📎 ${isSelected.file.name}` : '📤 Загрузить'}
                                        </label>
                                    )}
                                </div>
                                {errors[errorKey] && (
                                    <div className="booking-error">
                                        <AlertCircle size={14} /> {errors[errorKey]}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* ИТОГО */}
                <div className="booking-total">
                    <div className="booking-total-row">
                        <span className="booking-total-label">Тур ({booking.people} чел.):</span>
                        <span className="booking-total-value">{Math.floor(totals.base)} ₽</span>
                    </div>
                    <div className="booking-total-row">
                        <span className="booking-total-label">Аренда снаряжения:</span>
                        <span className="booking-total-value">{Math.floor(totals.equip)} ₽</span>
                    </div>
                    <div className="booking-total-row">
                        <span>Итого:</span>
                        <span className="booking-total-final">{Math.floor(totals.final)} ₽</span>
                    </div>
                </div>

                {/* СОГЛАСИЕ */}
                <label style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', marginBottom: '20px' }}>
                    <input
                        type="checkbox"
                        checked={booking.agreed}
                        onChange={() => {
                            setBooking(p => ({ ...p, agreed: !p.agreed }));
                            setErrors({ ...errors, agreed: null });
                        }}
                    />
                    <span style={{ fontSize: '0.875rem', color: errors.agreed ? '#ef4444' : '#aaa' }}>
                        Я ознакомлен с правилами и несу ответственность за предоставленные данные
                    </span>
                </label>
                {errors.agreed && (
                    <div className="booking-error" style={{ marginTop: '-15px', marginBottom: '15px' }}>
                        <AlertCircle size={14} /> {errors.agreed}
                    </div>
                )}

                {/* КНОПКА */}
                <button
                    onClick={handleConfirm}
                    className="booking-submit-btn"
                >
                    Забронировать
                </button>

                {status && (
                    <div style={{
                        marginTop: '20px',
                        textAlign: 'center',
                        color: status.includes('Успешно') ? '#10b981' : '#3b82f6'
                    }}>
                        {status}
                    </div>
                )}
            </div>
        </div>
    );
};

export default BookingPage;