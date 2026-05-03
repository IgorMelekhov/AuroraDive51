# Создай новый файл backend/api/email_utils.py

from django.core.mail import send_mail
from django.conf import settings


def send_booking_approved_email(booking):
    """Email при одобрении бронирования"""
    subject = 'Заявка одобрена - требуется оплата'

    # Форматируем срок оплаты
    deadline_str = booking.payment_deadline.strftime(
        '%d.%m.%Y %H:%M') if booking.payment_deadline else 'в ближайшее время'

    message = f"""
Здравствуйте!

Ваша заявка на {booking.activity.title} одобрена!

Детали бронирования:
- Дата мероприятия: {booking.booking_for_date.strftime('%d.%m.%Y')}
- Количество человек: {booking.number_of_people}
- Сумма: {booking.total_price} ₽

Пожалуйста, оплатите бронирование до {deadline_str}.

Для оплаты:
1. Войдите в личный кабинет: {settings.FRONTEND_URL}/profile
2. Найдите ваше бронирование
3. Нажмите кнопку "Оплатить"

Ждём вас на погружении!

--
С уважением,
Команда AuroraDive 51
    """

    recipient = booking.user.email if booking.user else booking.guest_email

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient],
            fail_silently=False,
        )
        return True
    except Exception as e:
        print(f"Ошибка отправки email: {e}")
        return False


def send_booking_rejected_email(booking):
    """Email при отклонении бронирования"""
    subject = 'Заявка отклонена'

    reason = booking.rejection_reason or 'Причина не указана'

    message = f"""
Здравствуйте!

К сожалению, мы не можем принять вашу заявку на {booking.activity.title}.

Причина отклонения:
{reason}

Вы можете:
- Связаться с нами для уточнения деталей
- Подать новую заявку после устранения причины отказа

Контакты:
Телефон: +7 (921) 725-66-18
Email: polar_star51@mail.ru

--
С уважением,
Команда AuroraDive 51
    """

    recipient = booking.user.email if booking.user else booking.guest_email

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient],
            fail_silently=False,
        )
        return True
    except Exception as e:
        print(f"Ошибка отправки email: {e}")
        return False


def send_booking_created_email(booking):
    """Email при создании бронирования"""
    subject = 'Заявка принята на проверку'

    message = f"""
Здравствуйте!

Ваша заявка на {booking.activity.title} успешно принята и направлена на проверку.

Детали:
- Дата мероприятия: {booking.booking_for_date.strftime('%d.%m.%Y')}
- Количество человек: {booking.number_of_people}
- Статус: На проверке

Мы свяжемся с вами в течение 24 часов.

Следить за статусом заявки можно в личном кабинете:
{settings.FRONTEND_URL}/profile

--
С уважением,
Команда AuroraDive 51
    """

    recipient = booking.user.email if booking.user else booking.guest_email

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient],
            fail_silently=False,
        )
        return True
    except Exception as e:
        print(f"Ошибка отправки email: {e}")
        return False


def send_booking_paid_email(booking):
    """Email при успешной оплате"""
    subject = 'Оплата получена - бронирование подтверждено'

    message = f"""
Здравствуйте!

Оплата успешно получена!

Ваше бронирование подтверждено:
- Мероприятие: {booking.activity.title}
- Дата: {booking.booking_for_date.strftime('%d.%m.%Y')}
- Количество человек: {booking.number_of_people}

Важная информация:
- Приезжайте за 30 минут до начала
- Возьмите с собой сертификаты
- При необходимости - личное снаряжение

Ждём вас!

--
С уважением,
Команда AuroraDive 51
    """

    recipient = booking.user.email if booking.user else booking.guest_email

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient],
            fail_silently=False,
        )
        return True
    except Exception as e:
        print(f"Ошибка отправки email: {e}")
        return False