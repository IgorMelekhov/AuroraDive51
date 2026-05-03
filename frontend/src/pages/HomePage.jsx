import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import NewsList from '../components/NewsList';
import ReviewList from '../components/ReviewList';
import { STATIC_IMAGES } from '../constants/images'
import ReviewForm from '../components/ReviewForm';
import './HomePage.css';
import { getImageUrl } from '../utils/imageHelper';

const heroSlides = [
    {
        image: `${window.location.origin}/media/static_content/hero/hero-1.jpg`,
        title: 'Захватывающие погружения для захватывающих Людей!',
        subtitle: 'Групповые погружения со скидкой',
        cta: 'К турам',
        buttonText: 'Вперед к турам',
        actionType: 'scroll',  
            action: 'tours'  
    },
    {
        image: `${window.location.origin}/media/static_content/hero/hero-2.jpg`,
        title: 'Снарядитесь по полной!',
        subtitle: 'Современное и удобное снаряжение в аренду',
        cta: 'К снаряжению',
        actionType: 'link',  
            action: '/gear'  
    },
    {
        image: `${window.location.origin}/media/static_content/hero/hero-3.jpg`,
        title: 'Курсы для начинающих и опытных дайверов',
        subtitle: 'Сертификация международного уровня',
        buttonText: 'Вперед к курсам',
        cta: 'К курсам',
        actionType: 'scroll',  
            action: 'courses'  
    }
];

const HomePage = ({ user }) => {
    const [activities, setActivities] = useState([]);
    const [tours, setTours] = useState([]);
    const [courses, setCourses] = useState([]);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const handleCTAClick = (slide) => {
        if (slide.actionType === 'scroll') {
            const element = document.getElementById(slide.action);
            if (element) {
                element.scrollIntoView({ 
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        } else if (slide.actionType === 'link') {
            navigate(slide.action);
        }
    };

    useEffect(() => {
        api.get('activities/')
            .then(response => {
                const items = response.data.results || response.data;
                setActivities(items);
                setTours(items.filter(item => item.type === 'tour'));
                setCourses(items.filter(item => item.type === 'course'));
                setLoading(false);
            })
            .catch(error => {
                console.error(error);
                setLoading(false);
            });
    }, []);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    if (loading) return <div className="loader">Загрузка...</div>;

    return (
        <div>
            <section className="hero">
                <div className="hero-slider">
                    {heroSlides.map((slide, index) => (
                        <div
                            key={index}
                            className={`hero-slide ${index === currentSlide ? 'active' : ''}`}
                        >
                            <img
                                src={slide.image}
                                alt={slide.title}
                                className="hero-image"
                            />
                        </div>
                    ))}
                </div>
                <div className="hero-overlay"></div>

                <button
                    className="hero-arrow hero-arrow-left"
                    onClick={() => setCurrentSlide((prev) =>
                        (prev - 1 + heroSlides.length) % heroSlides.length
                    )}
                >
                    ‹
                </button>
                <button
                    className="hero-arrow hero-arrow-right"
                    onClick={() => setCurrentSlide((prev) =>
                        (prev + 1) % heroSlides.length
                    )}
                >
                    ›
                </button>

                <div className="hero-content" key={currentSlide}>
                    <h1 className="hero-title hero-text-animated">
                        {heroSlides[currentSlide].title}
                    </h1>
                    <p className="hero-subtitle hero-text-animated">
                        {heroSlides[currentSlide].subtitle}
                    </p>
                    <button 
                        className="hero-cta"
                        onClick={() => handleCTAClick(heroSlides[currentSlide])}
                    >
                        {heroSlides[currentSlide].cta}
                    </button>
                </div>

                <div className="slider-dots">
                    {heroSlides.map((_, index) => (
                        <span
                            key={index}
                            className={`dot ${index === currentSlide ? 'active' : ''}`}
                            onClick={() => setCurrentSlide(index)}
                        />
                    ))}
                </div>
            </section>

            <section className="about-section">
                <div className="about-card">
                    <div className="about-text">
                        <h2>Кратко о дайвинг-центре AuroraDive 51</h2>
                        <p>
                            Наш дайвинг-центр предлагает профессиональное обучение и незабываемые
                            подводные погружения в арктических водах.
                        </p>
                        <p>
                            Если же у нас вам не хватает опыта, то мы будем рады научить вас всему,
                            что знаем сами. Обучение может быть как индивидуальным, так и групповым.
                            Дабы арендовать снаряжение, создаётся бронирование, а в нём указывается
                            всё необходимое.
                        </p>
                    </div>
                    <div className="about-images">
                        {STATIC_IMAGES.about.map((img, index) => (
                            <div key={index} className="about-image">
                                <img src={img} alt={`О центре ${index + 1}`} />
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <NewsList />

            <section className="memo-section">
                <div className="memo-card">
                    <div className="memo-text">
                        <h2 className="memo-title">Памятка для дайверов!</h2>
                        <ul className="memo-list">
                            <li className="memo-item">
                                Наличие медицинской страховки обязательно!
                            </li>
                            <li className="memo-item">
                                Если у вас нет своего сертификата дайвера, то вы можете получить
                                его на наших курсах!
                            </li>
                            <li className="memo-item">
                                Для разного рода погружений требуются разные уровни сертификации.
                            </li>
                            <li className="memo-item">
                                Наши опытные инструкторы помогут вам в любой ситуации.
                            </li>
                            <li className="memo-item">
                                Снаряжение при необходимости можно арендовать у нас.
                            </li>
                            <li className="memo-item">
                                При групповых погружениях действуют скидки!
                            </li>
                            <li className="memo-item">
                                Погружения без инструктора для сертифицированных дайверов.
                            </li>
                        </ul>
                        <button className="memo-btn" onClick={() => navigate('/info')}>
                            Подробнее
                        </button>
                    </div>
                    <div className="memo-image">
                        <img src={STATIC_IMAGES.memo} alt="Памятка" />
                    </div>
                </div>
            </section>

            <section className="tours-section" id="tours">
                <div className="section-header">
                    <h2 className="section-title">Наши туры</h2>
                </div>
                <div className="tours-grid">
                    {tours.slice(0, 4).map(tour => (
                        <div key={tour.id} className="tour-card">
                            <div className="tour-image">
                                {tour.images && tour.images.length > 0 ? (
                                    <img
                                        src={getImageUrl(tour.images[0].url)}
                                        alt={tour.title}
                                    />
                                ) : (
                                    <div style={{ width: '100%', height: '100%', background: '#222' }} />
                                )}
                            </div>
                            <div className="tour-content">
                                <h3 className="tour-title">{tour.title}</h3>
                                <p className="tour-description">{tour.short_description}</p>
                                <button
                                    className="tour-btn"
                                    onClick={() => navigate(`/activity/${tour.id}`)}
                                >
                                    Подробнее
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="courses-section" id="courses">
                <div className="section-header">
                    <h2 className="section-title">Наши курсы</h2>
                    <p className="section-subtitle">Основные базовые уровни</p>
                </div>
                <div className="courses-grid">
                    {courses.slice(0, 4).map(course => (
                        <div key={course.id} className="course-card">
                            <div className="course-image">
                                {course.images && course.images.length > 0 ? (
                                    <img
                                        src={getImageUrl(course.images[0].url)}
                                        alt={course.title}
                                    />
                                ) : (
                                    <div style={{ width: '100%', height: '100%', background: '#222' }} />
                                )}
                            </div>
                            <div className="course-content">
                                <h3 className="course-title">{course.title}</h3>
                                <p className="course-description">{course.short_description}</p>
                                <button
                                    className="course-btn"
                                    onClick={() => navigate(`/activity/${course.id}`)}
                                >
                                    Подробнее
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
            <ReviewList />

            {user && <ReviewForm />}

            <section className="gallery-section">
                <div className="gallery-container">
                    <h2 className="gallery-title">Галерея</h2>
                    <div className="gallery-grid">
                        {STATIC_IMAGES.gallery.map((img, index) => (
                            <div key={index} className="gallery-item">
                                <img src={img} alt={`Фото ${index + 1}`} />
                            </div>
                        ))}
                    </div>
                    <button className="gallery-more-btn">Подробнее</button>
                </div>
            </section>

            <section className="map-section">
                <div className="map-container">
                    <iframe
                        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2143.123!2d33.074!3d68.97!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNjjCsDU4JzEzLjIiTiAzM8KwMDQnMjYuNCJF!5e0!3m2!1sru!2sru!4v1234567890"
                        loading="lazy">
                    </iframe>
                </div>
            </section>
        </div>
    );
};

export default HomePage;
