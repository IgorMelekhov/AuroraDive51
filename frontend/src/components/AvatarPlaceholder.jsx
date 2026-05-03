// AvatarPlaceholder.jsx - КРАСИВАЯ ЗАГЛУШКА ДЛЯ АВАТАРА

import React from 'react';
import './AvatarPlaceholder.css';

const AvatarPlaceholder = ({ user, size = 80, className = '' }) => {
    // Получить инициалы
    const getInitials = () => {
        if (!user) return '?';
        
        const name = user.name || '';
        const surname = user.surname || '';
        
        if (name && surname) {
            return `${name[0]}${surname[0]}`.toUpperCase();
        }
        
        if (user.full_name) {
            const parts = user.full_name.split(' ').filter(Boolean);
            if (parts.length >= 2) {
                return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
            }
            if (parts.length === 1) {
                return parts[0][0].toUpperCase();
            }
        }
        
        if (user.email) {
            return user.email[0].toUpperCase();
        }
        
        return '?';
    };

    // Генерация цвета на основе имени (чтобы у каждого пользователя был свой цвет)
    const getGradientColors = () => {
        const initials = getInitials();
        const charCode = initials.charCodeAt(0) + (initials.charCodeAt(1) || 0);
        
        const gradients = [
            ['#667eea', '#764ba2'], // Фиолетовый
            ['#f093fb', '#f5576c'], // Розовый
            ['#4facfe', '#00f2fe'], // Голубой
            ['#43e97b', '#38f9d7'], // Зеленый
            ['#fa709a', '#fee140'], // Персиковый
            ['#30cfd0', '#330867'], // Темно-синий
            ['#a8edea', '#fed6e3'], // Нежный
            ['#ff9a9e', '#fecfef'], // Розовый градиент
            ['#ffecd2', '#fcb69f'], // Оранжевый
            ['#ff6e7f', '#bfe9ff'], // Красно-голубой
            ['#e0c3fc', '#8ec5fc'], // Лавандовый
            ['#f77062', '#fe5196'], // Красный
            ['#c471f5', '#fa71cd'], // Пурпурный
            ['#48c6ef', '#6f86d6'], // Синий
            ['#feac5e', '#c779d0'], // Желто-фиолетовый
        ];
        
        const index = charCode % gradients.length;
        return gradients[index];
    };

    const initials = getInitials();
    const [color1, color2] = getGradientColors();

    return (
        <div 
            className={`avatar-placeholder ${className}`}
            style={{
                width: `${size}px`,
                height: `${size}px`,
                background: `linear-gradient(135deg, ${color1}, ${color2})`,
                fontSize: `${size * 0.4}px`
            }}
        >
            {initials}
        </div>
    );
};

export default AvatarPlaceholder;
