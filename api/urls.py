from django.urls import path
from .views import delete_document_view, delete_qualification_view, document_template_list_view, download_qualification_view, equipment_by_type_view, equipment_type_list_view, order_cancel_view, order_qr_view, password_reset_confirm_view, password_reset_request_view, profile_full_view, profile_order_view, profile_update_view, qualification_list_view, review_create_view, simulate_payment_view, souvenir_detail_view, souvenir_list_view, upload_qualification_view, upload_user_document_view, user_register_view, login_view, logout_view, activity_list_view, activity_create_view, \
    activity_detail_view, equipment_list_view, equipment_detail_view, booking_cancel_view
from .views import discount_list_view, discount_detail_view,news_list_view, news_detail_view,review_list_view,review_detail_view
from .views import booking_create_view, order_create_view
from django.conf import settings
from django.conf.urls.static import static
urlpatterns = [
    path('register/', user_register_view, name='api-register'),
    path('login/', login_view, name='api-login'),
    path('logout/', logout_view, name='api-logout'),
    path('activities/', activity_list_view, name='api-activities'),
    path('activities/create/', activity_create_view, name='api-activity-create'),
    path('activities/<int:pk>/', activity_detail_view, name='api-activity-detail'),
    path('equipment/', equipment_list_view, name='api-equipment-list'),
    path('equipment/<int:pk>/', equipment_detail_view, name='api-equipment-detail'),
    path('discount/', discount_list_view, name='api-discount-list'),
    path('discount/<int:pk>/', discount_detail_view, name='api-discount-detail'),
    path('news/', news_list_view, name='api-news-list'),
    path('news/<int:pk>/', news_detail_view, name='api-news-detail'),
    path('review/', review_list_view, name='api-review-list'),
    path('review/<int:pk>/', review_detail_view, name='api-review-detail'),
    path('review/create/', review_create_view, name='api-create-view'),
    path('booking/create/', booking_create_view, name='api-booking-create'),
    path('booking/<int:pk>/cancel/', booking_cancel_view, name='api-booking-cancel'),
    path('orders/create/', order_create_view, name='order-create'),
    path('profile/full/', profile_full_view, name='profile-view'),
    path('profile/update/', profile_update_view, name='profile-update'),
    path('souvenirs/', souvenir_list_view, name='api-souvenir-list'),
    path('souvenirs/<int:pk>/', souvenir_detail_view, name='api-souvenir-detail'),
    path('qualifications/', qualification_list_view, name='api-qualification-list'),
    path('upload-qualification/', upload_qualification_view, name='api-upload-qualification'),
    path('document-templates/', document_template_list_view, name='api-document-templates'),
    path('profile/upload-doc/', upload_user_document_view, name='api-upload-doc'),
    path('equipment-types/', equipment_type_list_view, name='api-equipment-types'),
    path('equipment/by-type/<int:type_id>/', equipment_by_type_view, name='api-equipment-by-type'),
    path('profile/orders/', profile_order_view, name='profile-orders'),
    path('qualification/<int:qual_id>/delete/', delete_qualification_view, name='delete_qualification_view'),
    path('qualification/<int:qual_id>/download/', download_qualification_view, name='download_qualification_view'),
    path('document/<int:doc_id>/delete/', delete_document_view, name='delete_document_view'),
    path('order/<int:order_id>/qr/', order_qr_view, name='order-qr'),
    path('payment/simulate/', simulate_payment_view, name='payment-simulate'),
    path('password-reset/request/', password_reset_request_view, name='password-reset-request'),
    path('password-reset/confirm/', password_reset_confirm_view, name='password-reset-confirm'),
    path('order/<int:order_id>/cancel/', order_cancel_view, name='order-cancel'),
]
if settings.DEBUG: urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)