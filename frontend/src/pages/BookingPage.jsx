import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { Minus, Plus, X, Download, CheckCircle } from 'lucide-react';

const BASE = 'http://localhost:8000';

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
        }).catch(err => console.error("Ошибка загрузки", err));
        if (activity?.type === 'tour' && activity.necessary_gear_types) {
            if (selectedEquip.length === 0) {
                activity.necessary_gear_types.forEach(type => {
                    addEquip(type);
                });
            }
        }
    }, [id, user?.id]);

    const totals = useMemo(() => {
        if (!activity) return { base: 0, equip: 0, total: 0, final: 0 };

        const base = parseFloat(activity.price) * booking.people;

        const equip = activity.type === 'tour'
            ? selectedEquip.reduce((sum, i) => sum + i.price, 0)
            : 0;
        const discPercent = Math.min(
            meta.discounts.filter(d => selectedDiscounts.includes(d.id)).reduce((s, d) => s + d.percent, 0),
            100
        );
        const total = base + equip;
        return { base, equip, total, final: total * (1 - discPercent / 100) };
    }, [activity, booking.people, selectedEquip, selectedDiscounts, meta.discounts]);


    const addEquip = async (type) => {
        const firstBrand = meta.equipment.find(e => e.type === type);
        if (!firstBrand) return;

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
    };
    const handleBrandChange = async (tempId, newEquipId) => {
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
    };

    const handleConfirm = async () => {
        if (!booking.date) return toast.warning("Пожалуйста, выберите дату погружения!");
        if (!booking.agreed) return toast.warning("Необходимо согласие с правилами!");

        setStatus('Оформляем погружение...');

        const fd = new FormData();

        const payload = {
            activity_id: parseInt(id),
            booking_for_date: `${booking.date}T${booking.time}:00Z`,
            number_of_people: booking.people,
            rented_equipment: selectedEquip.map(e => ({
                stock_id: parseInt(e.stock_id),
                quantity: 1
            })),
            discount_ids: selectedDiscounts,
            ...(!user && {
                guest_name: guest.guest_name,
                guest_email: guest.guest_email,
                guest_phone: guest.guest_phone
            })
        };

        console.log("Отправляем данные:", payload);

        fd.append('data', JSON.stringify(payload));

        files.guest.forEach((f, i) => fd.append(`guest_doc_${i}`, f));
        files.discount.forEach((f, i) => fd.append(`discount_doc_${i}`, f));
        files.legal.forEach(item => fd.append(`legal_doc_${item.docId}`, item.file));

        try {
            const res = await api.post('booking/create/', fd, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            setStatus(`Успешно! Номер брони: ${res.data.id}`);
            setTimeout(() => navigate(user ? '/profile' : '/'), 3000);
        } catch (err) {
            console.error("Ошибка сервера:", err.response?.data);
            const errorData = err.response?.data;

            if (errorData?.errors) {
                const firstErr = Object.entries(errorData.errors)[0];
                setStatus(`Ошибка в поле ${firstErr[0]}: ${firstErr[1][0]}`);
            } else {
                setStatus(`Ошибка: ${errorData?.error || "Неизвестная ошибка"}`);
            }
        }
    };

    if (!activity) return <div style={st.loader}>Загрузка...</div>;

    const groupedEq = meta.equipment.reduce((acc, e) => ({ ...acc, [e.type]: [...(acc[e.type] || []), e] }), {});

    return (
        <div style={st.container}>
            <div style={st.card}>
                <h2 style={{ color: '#3b82f6' }}>{activity.title}</h2>
                <p style={{ color: '#888', marginBottom: '20px' }}>Оформление бронирования</p>

                <div style={st.section}>
                    <div style={st.counter}>
                        <button style={st.roundBtn} onClick={() => setBooking(p => ({ ...p, people: Math.max(1, p.people - 1) }))}><Minus /></button>
                        <span style={{ fontSize: '2rem', fontWeight: 'bold' }}>{booking.people}</span>
                        <button style={st.roundBtn} onClick={() => setBooking(p => ({ ...p, people: p.people + 1 }))}><Plus /></button>
                    </div>
                    <label style={st.label}>Дата погружения:</label>
                    <input type="date" style={st.input} min={activity.start_date} max={activity.end_date}
                        onChange={e => setBooking(p => ({ ...p, date: e.target.value }))} />

                    <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                        {['10:00', '15:00'].map(t => (
                            <button key={t} onClick={() => setBooking(p => ({ ...p, time: t }))}
                                style={booking.time === t ? st.activeTimeBtn : st.timeBtn}>
                                {t === '10:00' ? 'День' : 'Вечер'} ({t})
                            </button>
                        ))}
                    </div>
                </div>

                {!user && (
                    <div style={st.section}>
                        <h4>Контактные данные</h4>
                        <input placeholder="ФИО" style={st.input} onChange={e => setGuest({ ...guest, guest_name: e.target.value })} />
                        <input placeholder="Email" type="email" style={st.input} onChange={e => setGuest({ ...guest, guest_email: e.target.value })} />
                        <input placeholder="Телефон" style={st.input} onChange={e => setGuest({ ...guest, guest_phone: e.target.value })} />

                        <label style={{ ...st.label, marginTop: '10px' }}>Ваши сертификаты (сканы):</label>
                        <input type="file" multiple style={st.input} onChange={e => setFiles({ ...files, guest: [...e.target.files] })} />
                    </div>
                )}

                {activity.type === 'tour' ? (
                    <div style={st.section}>
                        <h4>Аренда снаряжения</h4>
                        <div style={st.rowGap}>
                            {Object.keys(groupedEq).map(type => (
                                <button key={type} onClick={() => addEquip(type)} style={st.addBtn}>+ {type}</button>
                            ))}
                        </div>
                        {selectedEquip.map(item => (
                            <div key={item.tempId} style={st.rentalRow}>
                                <div style={{ flex: 1, textAlign: 'left' }}>
                                    <span style={st.label}>{item.type}</span>
                                    <div style={{ display: 'flex', gap: '5px', marginTop: '5px' }}>
                                        <select
                                            value={item.equipId}
                                            onChange={(e) => handleBrandChange(item.tempId, e.target.value)}
                                            style={st.select}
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
                                            style={st.select}
                                        >
                                            {item.availableStocks.map(s => (
                                                <option key={s.id} value={s.id}>{s.size} ({Math.floor(s.rental_price)} ₽)</option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Блок умного подбора */}
                                    <div style={{ marginTop: '10px', background: '#111', padding: '10px', borderRadius: '8px' }}>
                                        <span style={{ fontSize: '0.7rem', color: '#888' }}>Помочь с размером?</span>
                                        <div style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                                            <input
                                                type="number"
                                                placeholder="Рост"
                                                style={st.miniInput}
                                                onChange={(e) => autoSelectSize(item.tempId, e.target.value, null)}
                                            />
                                            <input
                                                type="number"
                                                placeholder="Вес"
                                                style={st.miniInput}
                                                onChange={(e) => autoSelectSize(item.tempId, null, e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <X color="#ef4444" size={20} cursor="pointer" onClick={() => setSelectedEquip(selectedEquip.filter(i => i.tempId !== item.tempId))} />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={st.infoBox}>
                        <CheckCircle size={20} color="#10b981" />
                        <div style={{ textAlign: 'left' }}>
                            <h4 style={{ margin: 0, color: '#10b981' }}>Снаряжение включено</h4>
                            <p style={{ margin: '5px 0 0 0', fontSize: '0.8rem', color: '#888' }}>
                                Для учебных курсов всё необходимое профессиональное снаряжение
                                уже включено в стоимость обучения.
                            </p>
                        </div>
                    </div>
                )}
                <div style={st.section}>
                    <h4>Доступные скидки</h4>
                    {meta.discounts.map(d => (
                        <label key={d.id} style={st.agreeLabel}>
                            <input type="checkbox" onChange={e => {
                                if (e.target.checked) setSelectedDiscounts([...selectedDiscounts, d.id]);
                                else setSelectedDiscounts(selectedDiscounts.filter(id => id !== d.id));
                            }} />
                            <span>{d.percent}% — {d.reasons_for_the_discount}</span>
                        </label>
                    ))}
                    {selectedDiscounts.length > 0 && (
                        <input type="file" style={st.input} onChange={e => setFiles({ ...files, discount: [...e.target.files] })} />
                    )}
                </div>
                <div style={st.section}>
                    <h4>Необходимые формы</h4>
                    {activity.required_documents.map(doc => {
                        const hasInProfile = user && profile?.documents?.some(d => d.title === doc.title);
                        const isSelected = files.legal.find(f => f.docId === doc.id);

                        return (
                            <div key={doc.id} style={st.docRow}>
                                <div style={{ textAlign: 'left' }}>
                                    <div style={{ fontSize: '0.85rem' }}>{doc.title}</div>
                                    <a href={`${BASE}${doc.template_url}`} download style={st.link}>📥 Скачать бланк</a>
                                </div>
                                {hasInProfile ? <CheckCircle color="#10b981" size={20} /> : (
                                    <label style={isSelected ? st.fileReady : st.fileBtn}>
                                        <input type="file" hidden onChange={e => setFiles({ ...files, legal: [...files.legal, { docId: doc.id, file: e.target.files[0] }] })} />
                                        {isSelected ? '📎 Готов' : '📤 Загрузить'}
                                    </label>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div style={st.summary}>
                    <div style={st.flexBetween}><span>Тур ({booking.people} чел.):</span> <span>{totals.base} ₽</span></div>
                    <div style={st.flexBetween}><span>Аренда снаряжения:</span> <span>{totals.equip} ₽</span></div>
                    <div style={{ ...st.flexBetween, fontWeight: 'bold', fontSize: '1.2rem', marginTop: '10px', color: '#3b82f6' }}>
                        <span>Итого:</span> <span>{Math.floor(totals.final)} ₽</span>
                    </div>
                </div>

                <label style={st.agreeLabel}>
                    <input type="checkbox" checked={booking.agreed} onChange={() => setBooking(p => ({ ...p, agreed: !p.agreed }))} />
                    <span>Я ознакомлен с правилами и несу ответственность за предоставленные данные</span>
                </label>

                <button disabled={!booking.agreed} onClick={handleConfirm} style={{ ...st.mainBtn, opacity: booking.agreed ? 1 : 0.5 }}>
                    Забронировать
                </button>
                {status && <div style={st.status}>{status}</div>}
            </div>
        </div>
    );
};

const st = {
    container: { background: '#050505', color: 'white', minHeight: '100vh', padding: '20px', fontFamily: 'system-ui' },
    card: { background: '#111', maxWidth: '550px', margin: '0 auto', padding: '30px', borderRadius: '24px', border: '1px solid #222' },
    section: { marginBottom: '25px', borderBottom: '1px solid #222', paddingBottom: '20px' },
    label: { fontSize: '0.8rem', color: '#666', display: 'block', textAlign: 'left', marginTop: '10px' },
    input: { background: '#1a1a1a', border: '1px solid #333', color: 'white', padding: '12px', borderRadius: '10px', width: '100%', marginTop: '5px', boxSizing: 'border-box' },
    counter: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '25px', marginBottom: '20px' },
    roundBtn: { background: '#222', border: '1px solid #333', color: 'white', width: '45px', height: '45px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    addBtn: { background: '#1e293b', color: '#3b82f6', border: '1px solid #3b82f6', padding: '6px 14px', borderRadius: '20px', cursor: 'pointer', fontSize: '0.8rem' },
    rentalRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#000', padding: '12px', borderRadius: '12px', marginTop: '10px', border: '1px solid #222' },
    select: { background: '#111', color: 'white', border: '1px solid #333', padding: '6px', borderRadius: '8px', fontSize: '0.8rem', width: '120px' },
    timeBtn: { flex: 1, background: '#111', color: '#666', border: '1px solid #333', padding: '10px', borderRadius: '10px', cursor: 'pointer' },
    activeTimeBtn: { flex: 1, background: '#2563eb', color: 'white', border: '1px solid #2563eb', padding: '10px', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' },
    docRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', background: '#1a1a1a', padding: '10px', borderRadius: '10px' },
    fileBtn: { background: '#333', padding: '6px 12px', borderRadius: '8px', fontSize: '0.8rem', cursor: 'pointer' },
    fileReady: { background: '#064e3b', color: '#10b981', padding: '6px 12px', borderRadius: '8px', fontSize: '0.8rem' },
    link: { color: '#3b82f6', fontSize: '0.75rem', textDecoration: 'none', marginTop: '4px', display: 'inline-block' },
    summary: { background: '#1a1a1a', padding: '20px', borderRadius: '16px', marginBottom: '20px' },
    flexBetween: { display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', marginBottom: '8px' },
    mainBtn: { width: '100%', background: '#2563eb', color: 'white', border: 'none', padding: '18px', borderRadius: '14px', fontWeight: 'bold', cursor: 'pointer', fontSize: '1rem' },
    agreeLabel: { display: 'flex', gap: '12px', fontSize: '0.85rem', color: '#aaa', marginBottom: '15px', textAlign: 'left', cursor: 'pointer', alignItems: 'flex-start' },
    status: { marginTop: '20px', padding: '12px', background: '#1e293b', borderRadius: '10px', color: '#3b82f6', textAlign: 'center' },
    rowGap: { display: 'flex', gap: '8px', flexWrap: 'wrap' },
    loader: { color: 'white', textAlign: 'center', marginTop: '100px' }
};

export default BookingPage;