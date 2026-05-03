// src/constants/images.js

// Используем текущий домен вместо хардкода localhost!
const BASE_URL = typeof window !== 'undefined' 
    ? window.location.origin 
    : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000');

export const STATIC_IMAGES = {
    hero: [
        `${BASE_URL}/media/static_content/hero/hero-1.jpg`,
        `${BASE_URL}/media/static_content/hero/hero-2.jpg`,
        `${BASE_URL}/media/static_content/hero/hero-3.jpg`,
    ],
    about: [
        `${BASE_URL}/media/static_content/about/about-1.jpg`,
        `${BASE_URL}/media/static_content/about/about-2.jpg`,
    ],
    memo: `${BASE_URL}/media/static_content/memo/memo.jpg`,
    gallery: [
        `${BASE_URL}/media/static_content/gallery/gallery-1.jpg`,
        `${BASE_URL}/media/static_content/gallery/gallery-2.jpg`,
        `${BASE_URL}/media/static_content/gallery/gallery-3.jpg`,
    ],
    Logo: `${BASE_URL}/media/static_content/navbar/Logo.png`,
};
