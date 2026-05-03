from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path, include, re_path
from django.views import View
from django.http import FileResponse
from pathlib import Path
import mimetypes


class ServeFrontend(View):
    def get(self, request, path=''):
        frontend_dir = Path(settings.BASE_DIR) / 'frontend' / 'dist'

        if path:
            file_path = frontend_dir / path
            if file_path.exists() and file_path.is_file():
                content_type, _ = mimetypes.guess_type(str(file_path))
                response = FileResponse(open(file_path, 'rb'))
                if content_type:
                    response['Content-Type'] = content_type
                return response

        index_path = frontend_dir / 'index.html'
        return FileResponse(open(index_path, 'rb'), content_type='text/html')


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('api.urls')),
]

# Media - ПРОСТО ТАК, БЕЗ ХИТРОСТЕЙ!
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Frontend
urlpatterns += [
    re_path(r'^(?!api/|admin/|media/)(?P<path>.*)$', ServeFrontend.as_view()),
]