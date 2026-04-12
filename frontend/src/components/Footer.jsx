import React from 'react';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import './Footer.css'; 

const Footer = () => {
    const year = new Date().getFullYear();

    return (
        <footer className="footer">
            <div className="footer-container">
                <div className="footer-column-left">
                    <h3 className="footer-logo">AuroraDive 51</h3>
                    <p className="footer-copyright">Copyright © 2021 - {year}</p>
                    <p className="footer-legal">ИНН 123456789012</p>
                    <p className="footer-legal">ОГРН 123456789012345</p>
                    
                    <div className="footer-socials">
                        Все соцсети заблокированы в РФ
                    </div>
                </div>

                <div className="footer-column-center">
                    <div className="footer-crab-icon">🦀</div>
                </div>

                <div className="footer-column-right">
                    <div className="footer-contact-item">
                        <Mail size={18} className="footer-contact-icon" />
                        <span>polar_star51@mail.ru</span>
                    </div>
                    <div className="footer-contact-item">
                        <Phone size={18} className="footer-contact-icon" />
                        <span>+7 (921) 725-66-18</span>
                    </div>
                    <div className="footer-contact-item">
                        <MapPin size={18} className="footer-contact-icon" />
                        <span>г. Мурманск, ул. Шолохова, д. 34</span>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;