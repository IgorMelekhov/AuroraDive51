// SwimmingFish.jsx - ИНТЕРАКТИВНЫЕ РЫБКИ НА ФОНЕ

import React, { useEffect, useRef, useState } from 'react';
import './SwimmingFish.css';

const SwimmingFish = ({ count = 30 }) => {
    const containerRef = useRef(null);
    const [fish, setFish] = useState([]);
    const mousePos = useRef({ x: 0, y: 0 });
    const fishRefs = useRef([]);

    // Создание рыбок при монтировании
    useEffect(() => {
        const initialFish = Array.from({ length: count }, (_, i) => ({
            id: i,
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            speedX: (Math.random() - 0.5) * 2,
            speedY: (Math.random() - 0.5) * 2,
            size: Math.random() * 0.5 + 0.5, // 0.5 - 1
            rotation: Math.random() * 360,
            type: Math.floor(Math.random() * 3) + 1, // 1, 2, или 3
        }));
        setFish(initialFish);
        fishRefs.current = initialFish;
    }, [count]);

    // Отслеживание мыши
    useEffect(() => {
        const handleMouseMove = (e) => {
            mousePos.current = { x: e.clientX, y: e.clientY };
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

    // Анимация рыбок
    useEffect(() => {
        let animationFrame;

        const animate = () => {
            setFish((prevFish) =>
                prevFish.map((f) => {
                    let newX = f.x + f.speedX;
                    let newY = f.y + f.speedY;
                    let newSpeedX = f.speedX;
                    let newSpeedY = f.speedY;
                    let newRotation = f.rotation;

                    // Реакция на мышку (убегают от курсора)
                    const dx = mousePos.current.x - f.x;
                    const dy = mousePos.current.y - f.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    const minDistance = 150; // Радиус реакции

                    if (distance < minDistance) {
                        // Рыбки убегают от курсора
                        const force = (minDistance - distance) / minDistance;
                        newSpeedX -= (dx / distance) * force * 0.5;
                        newSpeedY -= (dy / distance) * force * 0.5;
                    }

                    // Ограничение скорости
                    const maxSpeed = 3;
                    const speed = Math.sqrt(newSpeedX * newSpeedX + newSpeedY * newSpeedY);
                    if (speed > maxSpeed) {
                        newSpeedX = (newSpeedX / speed) * maxSpeed;
                        newSpeedY = (newSpeedY / speed) * maxSpeed;
                    }

                    // Поворот в сторону движения
                    if (Math.abs(newSpeedX) > 0.1 || Math.abs(newSpeedY) > 0.1) {
                        newRotation = Math.atan2(newSpeedY, newSpeedX) * (180 / Math.PI);
                    }

                    // Отражение от краев экрана
                    if (newX < 0 || newX > window.innerWidth) {
                        newSpeedX = -newSpeedX;
                        newX = Math.max(0, Math.min(window.innerWidth, newX));
                    }
                    if (newY < 0 || newY > window.innerHeight) {
                        newSpeedY = -newSpeedY;
                        newY = Math.max(0, Math.min(window.innerHeight, newY));
                    }

                    // Постепенное затухание скорости
                    newSpeedX *= 0.99;
                    newSpeedY *= 0.99;

                    // Добавление случайного движения
                    newSpeedX += (Math.random() - 0.5) * 0.1;
                    newSpeedY += (Math.random() - 0.5) * 0.1;

                    return {
                        ...f,
                        x: newX,
                        y: newY,
                        speedX: newSpeedX,
                        speedY: newSpeedY,
                        rotation: newRotation,
                    };
                })
            );

            animationFrame = requestAnimationFrame(animate);
        };

        animate();

        return () => cancelAnimationFrame(animationFrame);
    }, []);

    return (
        <div className="swimming-fish-container" ref={containerRef}>
            {fish.map((f) => (
                <div
                    key={f.id}
                    className={`fish fish-type-${f.type}`}
                    style={{
                        left: `${f.x}px`,
                        top: `${f.y}px`,
                        transform: `translate(-50%, -50%) rotate(${f.rotation}deg) scale(${f.size})`,
                    }}
                >
                    🐟
                </div>
            ))}
        </div>
    );
};

export default SwimmingFish;
