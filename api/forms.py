from django import forms
from .models import User
import re
from .models import Img, DiveSite, Qualification, DocumentTemplate
from django.contrib.auth.forms import UserCreationForm, UserChangeForm
from .models import Booking, EquipmentStock, Discount, Activity, Review, Souvenir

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

class UserRegisterForm(forms.ModelForm):
    password_confirm = forms.CharField(label="Подтверждение пароля", widget=forms.PasswordInput)

    class Meta:
        model = User
        fields = ['email', 'password', 'password_confirm', 'name', 'surname', 'patronymic', 'phone_number', 'date_of_birth']
        widgets = {
            'password': forms.PasswordInput,
        }

    def clean_name(self):
        name = self.cleaned_data.get('name')
        if not validate_name_part(name):
            raise forms.ValidationError('Имя может содержать только буквы и дефис.')
        return name

    def clean_surname(self):
        surname = self.cleaned_data.get('surname')
        if not validate_name_part(surname):
            raise forms.ValidationError('Фамилия может содержать только буквы и дефис.')
        return surname

    def clean_patronymic(self):
        patronymic = self.cleaned_data.get('patronymic')
        if patronymic and not validate_name_part(patronymic):
            raise forms.ValidationError('Отчество может содержать только буквы и дефис.')
        return patronymic

    def clean_password(self):
        password = self.cleaned_data.get('password')
        password_errors = validate_password(password)
        if password_errors:
            raise forms.ValidationError(password_errors)
        return password

    def clean(self):
        cleaned_data = super().clean()
        password = cleaned_data.get("password")
        password_confirm = cleaned_data.get("password_confirm")

        if password and password_confirm and password != password_confirm:
            self.add_error('password_confirm', "Пароли не совпадают")

    def save(self, commit=True):
        user = super().save(commit=False)
        user.set_password(self.cleaned_data["password"])
        if commit:
            user.save()
        return user

class CustomUserChangeForm(UserChangeForm):
    class Meta:
        model = User
        fields = "__all__" 


class ActivityForm(forms.Form):

    title = forms.CharField(max_length=255)
    description = forms.CharField(widget=forms.Textarea)
    price = forms.DecimalField(max_digits=10, decimal_places=2)
    start_date = forms.DateField()
    end_date = forms.DateField()
    active = forms.BooleanField(required=False, initial=True)
    max_people_count = forms.IntegerField()
    short_description = forms.CharField(max_length=255, required=False)
    suitable_for = forms.CharField(max_length=255, required=False)

    images = forms.ModelMultipleChoiceField(queryset=Img.objects.all(), required=False)
    dive_sites = forms.ModelMultipleChoiceField(queryset=DiveSite.objects.all(), required=False)
    required_qualifications = forms.ModelMultipleChoiceField(queryset=Qualification.objects.all(), required=False)
    required_documents = forms.ModelMultipleChoiceField(queryset=DocumentTemplate.objects.all(), required=False)
    type = forms.ChoiceField(choices=[('tour', 'Тур'), ('course', 'Курс')])
    duration_including_the_trip = forms.IntegerField(required=False)

    def clean(self):
        cleaned_data = super().clean()
        activity_type = cleaned_data.get('type')
        
        if activity_type == 'tour':
            if not cleaned_data.get('duration_including_the_trip'):
                self.add_error('duration_including_the_trip', 'Это поле обязательно для тура.')
        elif activity_type == 'course':
            if cleaned_data.get('duration_including_the_trip'):
                self.add_error('duration_including_the_trip', 'Это поле не должно быть заполнено для курса.')
        
        return cleaned_data

class BookingForm(forms.Form):
    activity_id = forms.IntegerField()
    booking_for_date = forms.DateTimeField()
    number_of_people = forms.IntegerField(min_value=1)
    rented_equipment = forms.JSONField(required=False)
    discount_ids = forms.ModelMultipleChoiceField(
        queryset=Discount.objects.filter(active=True), 
        required=False
    )
    guest_name = forms.CharField(max_length=255, required=False)
    guest_email = forms.EmailField(required=False)
    guest_phone = forms.CharField(max_length=50, required=False)

    def __init__(self, *args, **kwargs):
        self.request = kwargs.pop('request', None)
        super(BookingForm, self).__init__(*args, **kwargs)

    def clean_activity_id(self):
        
        activity_id = self.cleaned_data.get('activity_id')
        try:
            activity = Activity.objects.get(pk=activity_id, active=True)
        except Activity.DoesNotExist:
            raise forms.ValidationError("Активное мероприятие с таким ID не найдено.")
        return activity

    def clean_rented_equipment(self):
        data = self.cleaned_data.get('rented_equipment')
        if not data:
            return [] 

        if not isinstance(data, list):
            raise forms.ValidationError("Ожидается список объектов.")
        
        validated_equipment = []
        for item in data:
            if not isinstance(item, dict) or 'stock_id' not in item or 'quantity' not in item:
                raise forms.ValidationError("Каждый элемент должен быть объектом с 'stock_id' и 'quantity'.")
            
            try:
                stock_id = int(item['stock_id'])
                quantity = int(item['quantity'])
                if quantity <= 0:
                    raise forms.ValidationError("Количество должно быть больше нуля.")
                
                
                stock_obj = EquipmentStock.objects.get(pk=stock_id)
                
                
                validated_equipment.append({'stock_obj': stock_obj, 'quantity': quantity})
                
            except (ValueError, TypeError):
                raise forms.ValidationError("stock_id и quantity должны быть целыми числами.")
            except EquipmentStock.DoesNotExist:
                raise forms.ValidationError(f"Складская позиция с ID {item['stock_id']} не найдена.")

        return validated_equipment
    
    def clean(self):
        
        cleaned_data = super().clean()
        is_guest_booking = False
        if self.request: 
            user = self.request.user
            is_guest_booking = not user.is_authenticated
        
        if is_guest_booking:
            
            if not cleaned_data.get('guest_name'):
                self.add_error('guest_name', 'Это поле обязательно для неавторизованных пользователей.')
            if not cleaned_data.get('guest_email'):
                self.add_error('guest_email', 'Это поле обязательно для неавторизованных пользователей.')
            if not cleaned_data.get('guest_phone'):
                self.add_error('guest_phone', 'Это поле обязательно для неавторизованных пользователей.')
        
        return cleaned_data

class ReviewForm(forms.ModelForm):
    class Meta:
        model = Review
        
        fields = ['content', 'rating', 'topic']


class OrderForm(forms.Form):
    souvenirs = forms.JSONField()

    discount_ids = forms.ModelMultipleChoiceField(
        queryset=Discount.objects.filter(active=True),
        required=False,
    )

    def clean_souvenirs(self):
        souvenirs_data = self.cleaned_data.get('souvenirs')

        if not isinstance(souvenirs_data, list) or not souvenirs_data:
            raise forms.ValidationError("Поле 'souvenirs' должно быть непустым списком.")

        cleaned_souvenirs = []
        for index, item in enumerate(souvenirs_data):
            if not isinstance(item, dict) or 'souvenir_id' not in item or 'quantity' not in item:
                raise forms.ValidationError(
                    f"Элемент {index} должен быть объектом с ключами 'souvenir_id' и 'quantity'."
                )

            try:
                souvenir_id = int(item['souvenir_id'])
                quantity = int(item['quantity'])
                if quantity <= 0:
                    raise forms.ValidationError(
                        f"Количество для элемента {index} должно быть больше нуля."
                    )

                souvenir = Souvenir.objects.get(pk=souvenir_id)
                if souvenir.availability < quantity:
                    raise forms.ValidationError(
                        f"Недостаточное количество сувенира '{souvenir.title}' на складе. "
                        f"Доступно: {souvenir.availability}, запрошено: {quantity}."
                    )

                cleaned_souvenirs.append(
                    {'souvenir_obj': souvenir, 'quantity': quantity}
                )

            except (ValueError, TypeError):
                raise forms.ValidationError(
                    f"souvenir_id и quantity для элемента {index} должны быть целыми числами."
                )
            except Souvenir.DoesNotExist:
                raise forms.ValidationError(
                    f"Сувенир с ID {item.get('souvenir_id')} не найден."
                )

        return cleaned_souvenirs