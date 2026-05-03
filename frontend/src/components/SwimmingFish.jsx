import React, { useEffect, useRef, useState } from 'react';
import './SwimmingFish.css';

const SwimmingFishWithImage = ({ count = 25 }) => {
    const containerRef = useRef(null);
    const [fish, setFish] = useState([]);
    const mousePos = useRef({ x: 0, y: 0 });

    useEffect(() => {
        const initialFish = Array.from({ length: count }, (_, i) => ({
            id: i,
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            speedX: (Math.random() - 0.5) * 5,
            speedY: (Math.random() - 0.5) * 5,
            size: Math.random() * 0.4 + 0.6, 
            rotation: Math.random() * 360,
            opacity: Math.random() * 0.5 + 0.3, 
        }));
        setFish(initialFish);
    }, [count]);

    useEffect(() => {
        const handleMouseMove = (e) => {
            mousePos.current = { x: e.clientX, y: e.clientY };
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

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

                    const dx = mousePos.current.x - f.x;
                    const dy = mousePos.current.y - f.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    const minDistance = 120;

                    if (distance < minDistance) {
                        const force = (minDistance - distance) / minDistance;
                        newSpeedX -= (dx / distance) * force * 0.8;
                        newSpeedY -= (dy / distance) * force * 0.8;
                    }
                    const maxSpeed = 2.5;
                    const speed = Math.sqrt(newSpeedX * newSpeedX + newSpeedY * newSpeedY);
                    if (speed > maxSpeed) {
                        newSpeedX = (newSpeedX / speed) * maxSpeed;
                        newSpeedY = (newSpeedY / speed) * maxSpeed;
                    }

                  
                    if (Math.abs(newSpeedX) > 0.1 || Math.abs(newSpeedY) > 0.1) {
                        newRotation = Math.atan2(newSpeedY, newSpeedX) * (180 / Math.PI);
                    }

                    if (newX < -50 || newX > window.innerWidth + 50) {
                        newSpeedX = -newSpeedX;
                        newX = Math.max(-50, Math.min(window.innerWidth + 50, newX));
                    }
                    if (newY < -50 || newY > window.innerHeight + 50) {
                        newSpeedY = -newSpeedY;
                        newY = Math.max(-50, Math.min(window.innerHeight + 50, newY));
                    }

                    newSpeedX *= 0.98;
                    newSpeedY *= 0.98;

                    newSpeedX += (Math.random() - 0.5) * 0.15;
                    newSpeedY += (Math.random() - 0.5) * 0.15;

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
                <img
                    key={f.id}
                    src={`${window.location.origin}/media/static_content/fish/fish.png`}
                    alt=""
                    className="fish-image"
                    style={{
                        left: `${f.x}px`,
                        top: `${f.y}px`,
                        transform: `translate(-50%, -50%) rotate(${f.rotation}deg) scale(${f.size})`,
                        opacity: f.opacity,
                    }}
                />
            ))}
        </div>
        
    );
};

export default SwimmingFishWithImage;
