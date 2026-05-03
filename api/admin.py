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
from .email_utils import (
    send_booking_approved_email,
    send_booking_rejected_email,
    send_booking_paid_email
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
    
@admin.register(Img)
class ImgAdmin(admin.ModelAdmin):
    list_display = ('title', 'type', 'image')
    list_filter = ('type',)  
    search_fields = ('title', 'description')

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('id', 'activity', 'user_info', 'booking_for_date', 'colored_status', 'total_price')
    list_filter = ('status', 'booking_for_date', 'activity')
    search_fields = ('user__email', 'guest_name', 'guest_email')
    readonly_fields = ('booking_date', 'total_price', 'user_profile_docs') 
    inlines = [RentedEquipmentInline, BookingDocumentInline]
    
    # ✅ ACTIONS В СПИСКЕ
    actions = [
        'approve_bookings',      
        'reject_bookings',      
        'mark_as_paid',          
        'mark_as_completed',     
        'mark_as_canceled'       
    ]
    
    fieldsets = (
        (None, {'fields': ('activity', 'status', 'total_price')}),
        ('Клиент', {'fields': ('user', 'user_profile_docs')}),
        ('Даты', {'fields': ('booking_for_date', 'booking_date')}),
        ('При отклонении', {'fields': ('rejection_reason',)}),
        ('При одобрении', {'fields': ('payment_deadline',)}),
    )
 
    def colored_status(self, obj):
        """Цветной статус"""
        colors = {
            'на проверке': '#FFA500',       
            'ожидает оплаты': '#3B82F6',   
            'отклонено': '#EF4444',        
            'оплачено': '#10B981',          
            'завершено': '#6B7280',        
            'отменено': '#9CA3AF',         
        }
        color = colors.get(obj.status, '#000')
        return format_html(
            '<span style="color: {}; font-weight: bold;">{}</span>',
            color, obj.get_status_display()
        )
    colored_status.short_description = 'Статус'
 
    def user_profile_docs(self, obj):
        if not obj.user:
            return "Бронирование от гостя (см. приложенные документы ниже)"
        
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
    user_profile_docs.short_description = "Сертификаты из профиля"
 
    def user_info(self, obj):
        if obj.user: 
            return obj.user.email
        return f"{obj.guest_name} (Гость)"
    user_info.short_description = 'Клиент'
 
    # ✅ ACTIONS С EMAIL - ВСЕ ВНУТРИ BookingAdmin!
    
    @admin.action(description='✅ Одобрить (→ ожидает оплаты)')
    def approve_bookings(self, request, queryset):
        """Одобряет заявки - переводит в 'ожидает оплаты'"""
        from django.utils import timezone
        from datetime import timedelta
        
        bookings_to_approve = queryset.filter(status='на проверке')
        
        updated_count = 0
        emailed_count = 0
        
        for booking in bookings_to_approve:
            booking.status = 'ожидает оплаты'
            booking.payment_deadline = timezone.now() + timedelta(days=3)
            booking.save()
            
            updated_count += 1
            
            # ✅ Отправляем email
            if send_booking_approved_email(booking):
                emailed_count += 1
        
        self.message_user(
            request, 
            f'Одобрено {updated_count} заявок. Email отправлен: {emailed_count}.'
        )
    
    @admin.action(description='❌ Отклонить заявку')
    def reject_bookings(self, request, queryset):
        """Отклоняет заявки с причиной"""
        bookings_to_reject = queryset.filter(status='на проверке')
        
        updated_count = 0
        emailed_count = 0
        
        for booking in bookings_to_reject:
            booking.status = 'отклонено'
            if not booking.rejection_reason:
                booking.rejection_reason = 'Не указана (заполните вручную в карточке бронирования)'
            booking.save()
            
            updated_count += 1
            
            # ✅ Отправляем email
            if send_booking_rejected_email(booking):
                emailed_count += 1
        
        self.message_user(
            request, 
            f'Отклонено {updated_count} заявок. Email отправлен: {emailed_count}. '
            f'Не забудьте указать причину отклонения в карточке бронирования!',
            level='warning'
        )
    
    @admin.action(description='💳 Отметить как "оплачено"')
    def mark_as_paid(self, request, queryset):
        """Ручная отметка об оплате"""
        bookings_to_pay = queryset.exclude(status__in=['оплачено', 'завершено', 'отменено'])
        
        updated_count = 0
        emailed_count = 0
        
        for booking in bookings_to_pay:
            booking.status = 'оплачено'
            booking.save()
            
            updated_count += 1
            
            # ✅ Отправляем email
            if send_booking_paid_email(booking):
                emailed_count += 1
        
        self.message_user(
            request,
            f'Отмечено как оплачено: {updated_count} шт. Email отправлен: {emailed_count}.'
        )
    
    @admin.action(description='🎉 Отметить как "завершено"')
    def mark_as_completed(self, request, queryset):
        """Тур/курс завершён"""
        updated = queryset.update(status='завершено')
        self.message_user(request, f'Отмечено как завершено: {updated} шт.')
    
    @admin.action(description='🚫 Отменить бронирование')
    def mark_as_canceled(self, request, queryset):
        """Отмена бронирования"""
        updated = queryset.update(status='отменено')
        self.message_user(request, f'Отменено: {updated} шт.')

admin.site.register(InstructorProfile)
admin.site.register(News)
admin.site.register(DiveSite)
admin.site.register(Qualification)
admin.site.register(Discount)
admin.site.register(Souvenir)
