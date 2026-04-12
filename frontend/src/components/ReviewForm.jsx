import React, { useState } from 'react';
import api from '../api/axios';
import './ReviewForm.css';  

const ReviewForm = ({ onReviewSent }) => {
    const [formData, setFormData] = useState({ topic: '', content: '', rating: 5 });
    const [message, setMessage] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('review/create/', formData);
            setMessage('Спасибо! Отзыв отправлен на модерацию.');
            setFormData({ topic: '', content: '', rating: 5 });
            if (onReviewSent) onReviewSent();
        } catch (err) {
            console.error(err);
            setMessage('Ошибка при отправке.');
        }
    };

    return (
        <div className="review-form-section">
            <div className="review-form-container">
                <div className="review-form-box">
                    <h3 className="review-form-title">Оставить отзыв</h3>
                    
                    <form onSubmit={handleSubmit} className="review-form">
                        <input 
                            className="review-form-input"
                            placeholder="Тема (например: Мой первый дайв)" 
                            value={formData.topic}
                            onChange={e => setFormData({...formData, topic: e.target.value})}
                            required
                        />
                        
                        <textarea 
                            className="review-form-textarea"
                            placeholder="Ваши впечатления..." 
                            value={formData.content}
                            onChange={e => setFormData({...formData, content: e.target.value})}
                            required
                        />
                        
                        <div className="review-form-row">
                            <label className="review-form-label">Оценка:</label>
                            <select 
                                className="review-form-select"
                                value={formData.rating} 
                                onChange={e => setFormData({...formData, rating: e.target.value})}
                            >
                                {[5,4,3,2,1].map(n => (
                                    <option key={n} value={n}>{n} звезд</option>
                                ))}
                            </select>
                            <button type="submit" className="review-form-btn">
                                Отправить
                            </button>
                        </div>
                    </form>
                    
                    {message && (
                        <p className={`review-form-message ${message.includes('Спасибо') ? 'success' : 'error'}`}>
                            {message}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ReviewForm;
