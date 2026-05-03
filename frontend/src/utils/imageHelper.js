// src/utils/imageHelper.js

/**
 * Преобразует относительный URL картинки в абсолютный
 * @param {string} url - URL картинки (может быть относительным или абсолютным)
 * @returns {string} - Абсолютный URL
 */
export const getImageUrl = (url) => {
  if (!url) return '';
  
  // Если URL уже абсолютный (начинается с http:// или https://)
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  // Если относительный - добавляем текущий домен
  // window.location.origin = https://your-ngrok-url.ngrok-free.dev
  return `${window.location.origin}${url}`;
};
