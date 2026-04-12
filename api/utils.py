import jwt
import datetime
from django.conf import settings
from django.http import JsonResponse
from functools import wraps
import re


def validate_password(password):
    errors = []
    if len(password) < 8:
        errors.append("Пароль должен быть не менее 8 символов.")
    if not re.search(r'[A-ZА-ЯЁ]', password):
        errors.append("Пароль должен содержать хотя бы одну заглавную букву.")
    if not re.search(r'[a-zа-яё]', password):
        errors.append("Пароль должен содержать хотя бы одну строчную букву.")
    if not re.search(r'[0-9]', password):
        errors.append("Пароль должен содержать хотя бы одну цифру.")
    return errors


def validate_name_part(name_part):
    if not re.fullmatch(r'[а-яА-ЯёЁa-zA-Z-]+', name_part):
        return False
    return True


def validate_phone_number(phone):
    """
    Допускает форматы: +7XXXXXXXXXX, 8XXXXXXXXXX, +38XXXXXXXXXX и т.д.
    Только цифры, пробелы, дефисы, скобки и ведущий плюс.
    Длина от 7 до 15 цифр (стандарт E.164).
    """
    digits_only = re.sub(r'[\s\-\(\)]', '', phone)
    if not re.fullmatch(r'\+?\d{7,15}', digits_only):
        return False
    return True


def login_required_json(view_func):
    """
    Декоратор для вью, требующих авторизации.
    Вместо редиректа возвращает JSON с ошибкой 401.
    """
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({'error': 'Необходима авторизация'}, status=401)
        return view_func(request, *args, **kwargs)
    return wrapper


def staff_required_json(view_func):
    """
    Декоратор для вью, требующих прав персонала (is_staff).
    """
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({'error': 'Необходима авторизация'}, status=401)
        if not request.user.is_staff:
            return JsonResponse({'error': 'Доступ запрещён'}, status=403)
        return view_func(request, *args, **kwargs)
    return wrapper


def manager_required_json(view_func):
    """
    Декоратор для вью, доступных менеджерам и администраторам.
    """
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({'error': 'Необходима авторизация'}, status=401)
        if request.user.role not in ('менеджер', 'админ') and not request.user.is_superuser:
            return JsonResponse({'error': 'Доступ запрещён'}, status=403)
        return view_func(request, *args, **kwargs)
    return wrapper
