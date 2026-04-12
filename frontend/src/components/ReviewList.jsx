import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import './ReviewList.css'; 

const ReviewList = () => {
    const [reviews, setReviews] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(false);

    const loadReviews = (page = 1) => {
        setLoading(true);
        api.get(`review/?page=${page}&limit=9`)
            .then(res => {
                setReviews(res.data.results || res.data);
                setTotalPages(res.data.num_pages || 1);
                setCurrentPage(page);
                setLoading(false);
            })
            .catch(err => {
                console.error("Ошибка загрузки отзывов", err);
                setLoading(false);
            });
    };

    useEffect(() => {
        loadReviews();
    }, []);

    const renderStars = (rating) => {
        return "★".repeat(Math.floor(rating)) + "☆".repeat(5 - Math.floor(rating));
    };

    return (
        <section className="reviews-section">
            <div className="reviews-container">
                <h2 className="reviews-title">Отзывы наших дайверов</h2>

                {loading ? (
                    <div className="reviews-loader">
                        <div className="reviews-loader-spinner"></div>
                        Загрузка отзывов...
                    </div>
                ) : (
                    <>
                        <div className="reviews-grid">
                            {reviews.map(rev => (
                                <div key={rev.id} className="review-card">
                                    <div className="review-header">
                                        <span className="review-author">
                                            {rev.user.name} {rev.user.surname}
                                        </span>
                                        <span className="review-stars">
                                            {renderStars(rev.rating)}
                                        </span>
                                    </div>
                                    <h4 className="review-topic">{rev.topic}</h4>
                                    <p className="review-content">{rev.content}</p>
                                    <span className="review-date">{rev.when_written}</span>
                                </div>
                            ))}
                        </div>

                        {totalPages > 1 && (
                            <div className="reviews-pagination">
                                <button
                                    onClick={() => loadReviews(currentPage - 1)}
                                    disabled={currentPage === 1}
                                    className="reviews-pagination-btn"
                                >
                                    ← Назад
                                </button>

                                <span className="reviews-pagination-info">
                                    Страница {currentPage} из {totalPages}
                                </span>

                                <button
                                    onClick={() => loadReviews(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                    className="reviews-pagination-btn"
                                >
                                    Вперёд →
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </section>
    );
};

export default ReviewList;
