# config/simple_cors.py

class SimpleCorsMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Получаем origin из запроса
        origin = request.META.get('HTTP_ORIGIN', '')

        # Обрабатываем запрос
        response = self.get_response(request)

        # Проверяем что origin безопасный
        if origin and any(domain in origin for domain in [
            'ngrok-free.dev',
            'ngrok.io',
            'localhost',
            '127.0.0.1'
        ]):
            # Добавляем CORS заголовки
            response['Access-Control-Allow-Origin'] = origin
            response['Access-Control-Allow-Credentials'] = 'true'
            response['Access-Control-Allow-Methods'] = 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
            response[
                'Access-Control-Allow-Headers'] = 'Accept, Accept-Encoding, Authorization, Content-Type, Origin, User-Agent, X-CSRFToken, X-Requested-With'
            response['Access-Control-Expose-Headers'] = 'Content-Type, Content-Length'

        # Для OPTIONS запросов
        if request.method == 'OPTIONS':
            response.status_code = 200
            response['Content-Length'] = '0'

        return response