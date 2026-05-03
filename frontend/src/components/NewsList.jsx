import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import './NewsList.css';
import { getImageUrl } from '../utils/imageHelper';  

const NewsList = () => {
    const [news, setNews] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(false);

    const loadNews = (page = 1) => {
        setLoading(true);
        api.get(`news/?page=${page}&limit=6`)
            .then(res => {
                setNews(res.data.results || res.data);
                setTotalPages(res.data.num_pages || 1);
                setCurrentPage(page);
                setLoading(false);
            })
            .catch(err => {
                console.error("Ошибка загрузки новостей", err);
                setLoading(false);
            });
    };

    useEffect(() => {
        loadNews();
    }, []);

    if (news.length === 0 && !loading) return null;

    return (
        <section className="news-section">
            <div className="news-container">
                <h2 className="news-title">Новости центра</h2>

                {loading ? (
                    <div className="news-loader">
                        <div className="news-loader-spinner"></div>
                        Загрузка новостей...
                    </div>
                ) : (
                    <>
                        <div className="news-grid">
                            {news.map(item => (
                                <div key={item.id} className="news-card">
                                    <div className="news-card-image-wrapper">
                                        {item.images && item.images.length > 0 ? (
                                            <img
                                                src={getImageUrl(item.images[0])}
                                                alt={item.title}
                                                className="news-card-image"
                                            />
                                        ) : (
                                            <div className="news-card-no-image">📰</div>
                                        )}
                                    </div>
                                    <div className="news-card-content">
                                        <span className="news-card-date">{item.date_of_publication}</span>
                                        <h3 className="news-card-title">{item.title}</h3>
                                        <p className="news-card-text">
                                            {item.content.substring(0, 100)}...
                                        </p>
                                        <span className="news-card-read-more">
                                            Читать далее →
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {totalPages > 1 && (
                            <div className="news-pagination">
                                <button
                                    onClick={() => loadNews(currentPage - 1)}
                                    disabled={currentPage === 1}
                                    className="news-pagination-btn"
                                >
                                    ← Назад
                                </button>

                                <span className="news-pagination-info">
                                    Страница {currentPage} из {totalPages}
                                </span>

                                <button
                                    onClick={() => loadNews(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                    className="news-pagination-btn"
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

export default NewsList;
