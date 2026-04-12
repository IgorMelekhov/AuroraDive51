from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django import forms
from django.utils.html import format_html

from api.forms import CustomUserChangeForm, UserRegisterForm
from .models import (
    EquipmentType, RentedEquipment, User, InstructorProfile, News, Review, Img, 
    DiveSite, Activity, Tour, Course, Booking, Order, OrderDetail, 
    Equipment, EquipmentStock, SizeMeasurement, Size, Qualification, 
    UserDocument, UserQualification, DocumentTemplate, BookingDocument, 
    Discount, Souvenir, Requirement
)

class UserQualificationInline(admin.TabularInline):
    model = UserQualification
    extra = 0

class UserDocumentInline(admin.TabularInline):
    model = UserDocument
    extra = 0

class RequirementInline(admin.TabularInline):
    model = Requirement 
    extra = 1

class TourInline(admin.StackedInline): 
    model = Tour
    extra = 0

class CourseInline(admin.StackedInline):
    model = Course
    extra = 0

class RentedEquipmentInline(admin.TabularInline):
    model = RentedEquipment
    extra = 0 
    readonly_fields = ('equipment_stock', 'quantity')

class OrderDetailInline(admin.TabularInline):
    model = OrderDetail
    extra = 0 
    readonly_fields = ('souvenir', 'souvenir_count')

class SizeMeasurementInline(admin.TabularInline):
    model = SizeMeasurement
    extra = 1

class EquipmentStockInline(admin.TabularInline):
    model = EquipmentStock
    extra = 1
    
class BookingDocumentInline(admin.TabularInline):
    model = BookingDocument
    extra = 0
    # Добавляем поле-ссылку 'view_file'
    readonly_fields = ('title', 'view_file', 'upload_date', 'status')
    fields = ('title', 'view_file', 'status')

    def view_file(self, obj):
        if obj.file:
            return format_html('<a href="{}" target="_blank">📄 Открыть документ</a>', obj.file.url)
        return "Файл не загружен"
    view_file.short_description = "Файл"

@admin.register(EquipmentType)
class EquipmentTypeAdmin(admin.ModelAdmin):
    list_display = ('name',)
    list_filter = ('active',)
    search_fields = ('name', 'description')
    
    def equipment_count(self, obj):
        """Показывает количество единиц снаряжения этого типа"""
        return obj.equipment_items.count()
    equipment_count.short_description = 'Количество позиций'
    
@admin.register(User)
class CustomUserAdmin(UserAdmin):
    form = CustomUserChangeForm        
    add_form = UserRegisterForm      
    inlines = [UserQualificationInline, UserDocumentInline]
    list_display = ('email', 'name', 'surname', 'role', 'is_staff', 'active')
    list_filter = ('role', 'is_staff', 'is_superuser', 'active') # Объединил фильтры
    search_fields = ('email', 'name', 'surname')
    ordering = ('email',)
    
    fieldsets = (
        (None, {'fields': ('email', 'password')}), 
        ('Личная информация', {'fields': ('name', 'surname', 'patronymic', 'date_of_birth', 'phone_number', 'avatar')}),
        ('Права доступа', {'fields': ('role', 'active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Важные даты', {'fields': ('last_login',)}),
    )

@admin.register(Activity)
class ActivityAdmin(admin.ModelAdmin):
    list_display = ('title', 'get_type', 'price', 'active', 'start_date', 'end_date')
    filter_horizontal = ('required_documents', 'images', 'dive_sites') 
    inlines = [RequirementInline, TourInline, CourseInline]

    def get_type(self, obj):
        if hasattr(obj, 'tour'): return "Тур"
        if hasattr(obj, 'course'): return "Курс"
        return "Не задан"
    get_type.short_description = 'Тип'

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('id', 'activity', 'user_info', 'booking_for_date', 'status', 'total_price')
    list_filter = ('status', 'booking_for_date', 'activity')
    search_fields = ('user__email', 'guest_name', 'guest_email')
    readonly_fields = ('booking_date', 'total_price') 
    inlines = [RentedEquipmentInline, BookingDocumentInline]
    actions = ['mark_as_confirmed', 'mark_as_completed', 'mark_as_canceled']
    readonly_fields = ('booking_date', 'total_price', 'user_profile_docs')
    fieldsets = (
        (None, {'fields': ('activity', 'status', 'total_price')}),
        ('Клиент', {'fields': ('user', 'user_profile_docs')}),
        ('Даты', {'fields': ('booking_for_date', 'booking_date')}),
    )

    def user_profile_docs(self, obj):
        if not obj.user:
            return "Бронирование от гостя (см. приложенные документы ниже)"
        
        # Собираем дипломы пользователя из его профиля
        quals = obj.user.userqualification_set.all()
        if not quals:
            return "В профиле пользователя нет загруженных дипломов"
            
        html = "<ul>"
        for q in quals:
            html += format_html(
                '<li>{} ({}) — <a href="{}" target="_blank">Просмотреть</a></li>',
                q.qualification.qualification_name, q.status, q.file.url
            )
        html += "</ul>"
        return format_html(html)

    user_profile_docs.short_description = "Сертификаты из профиля юзера"
    def user_info(self, obj):
        if obj.user: return obj.user.email
        return f"{obj.guest_name} (Гость)"
    user_info.short_description = 'Клиент'

    @admin.action(description='Отметить как "подтверждено"')
    def mark_as_confirmed(self, request, queryset): queryset.update(status='подтверждено')
    @admin.action(description='Отметить как "завершено"')
    def mark_as_completed(self, request, queryset): queryset.update(status='завершено')
    @admin.action(description='Отметить как "отменено"')
    def mark_as_canceled(self, request, queryset): queryset.update(status='отменено')

@admin.register(Equipment)
class EquipmentAdmin(admin.ModelAdmin):
    list_display = ('title', 'type', 'active', 'stock_count')
    list_filter = ('type', 'active')  
    search_fields = ('title', 'type__name', 'description')  
    inlines = [EquipmentStockInline]
    
    def stock_count(self, obj):
        """Количество складских позиций"""
        return obj.equipmentstock_set.count()
    stock_count.short_description = 'Позиций на складе'
    
    list_select_related = ('type',)  

@admin.register(Size)
class SizeAdmin(admin.ModelAdmin):
    list_display = ('name', 'equipment')
    inlines = [SizeMeasurementInline]

@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'order_status', 'total_cost')
    inlines = [OrderDetailInline]

@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('user', 'topic', 'rating', 'status', 'when_written')
    list_filter = ('status', 'rating')
    actions = ['publish_reviews', 'reject_reviews']
    
    @admin.action(description='Опубликовать')
    def publish_reviews(self, request, queryset): queryset.update(status='опубликован')
    @admin.action(description='Отклонить')
    def reject_reviews(self, request, queryset): queryset.update(status='отклонен')

@admin.register(DocumentTemplate)
class DocumentTemplateAdmin(admin.ModelAdmin):
    list_display = ('title', 'active')

@admin.register(Img)
class ImgAdmin(admin.ModelAdmin):
    list_display = ('title', 'type', 'image')
    list_filter = ('type',)  # Фильтр по типам
    search_fields = ('title', 'description')

admin.site.register(InstructorProfile)
admin.site.register(News)
admin.site.register(DiveSite)
admin.site.register(Qualification)
admin.site.register(Discount)
admin.site.register(Souvenir)
