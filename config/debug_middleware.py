# config/debug_middleware.py

class DebugMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response
        print("🔥🔥🔥 DebugMiddleware INITIALIZED!")

    def __call__(self, request):
        print("🔥🔥🔥 REQUEST RECEIVED!")
        print(f"  Path: {request.path}")
        print(f"  Method: {request.method}")
        print(f"  Host: {request.get_host()}")

        try:
            response = self.get_response(request)
            print(f"  Response status: {response.status_code}")
            return response
        except Exception as e:
            print(f"  ❌ ERROR: {e}")
            raise