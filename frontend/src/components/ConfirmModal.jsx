// ConfirmModal.jsx - КРАСИВОЕ МОДАЛЬНОЕ ОКНО

import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import './ConfirmModal.css';

const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, confirmText = 'Удалить', cancelText = 'Отмена' }) => {
    if (!isOpen) return null;

    const handleConfirm = () => {
        onConfirm();
        onClose();
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                {/* Иконка предупреждения */}
                <div className="modal-icon">
                    <AlertTriangle size={48} />
                </div>

                {/* Заголовок */}
                <h2 className="modal-title">{title}</h2>

                {/* Сообщение */}
                <p className="modal-message">{message}</p>

                {/* Кнопки */}
                <div className="modal-actions">
                    <button 
                        onClick={onClose} 
                        className="modal-btn modal-btn-cancel"
                    >
                        {cancelText}
                    </button>
                    <button 
                        onClick={handleConfirm} 
                        className="modal-btn modal-btn-confirm"
                    >
                        {confirmText}
                    </button>
                </div>

                {/* Кнопка закрытия */}
                <button 
                    onClick={onClose} 
                    className="modal-close"
                    aria-label="Закрыть"
                >
                    <X size={20} />
                </button>
            </div>
        </div>
    );
};

export default ConfirmModal;
