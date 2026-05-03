
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.core.exceptions import ValidationError


class CustomUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Поле Email должно быть установлено')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('active', True)
        extra_fields.setdefault('role', 'админ')

        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')

        return self.create_user(email, password, **extra_fields)

class Img(models.Model):
    TYPE_CHOICES = [
        ('avatar', 'Аватар'),
        ('activity', 'Активность'),
        ('equipment', 'Снаряжение'),
        ('souvenir', 'Сувенир'),
        ('news', 'Новость'),
        ('dive_site', 'Место погружения'),
        ('banner', 'Баннер'),
        ('other', 'Другое'),
    ]
    image = models.ImageField("Изображение", upload_to='images/')
    type = models.CharField("Тип", max_length=20, choices=TYPE_CHOICES, default='other')
    title = models.CharField("Название", max_length=255, null=True, blank=True)
    description = models.CharField("Описание", max_length=255, null=True, blank=True)
    class Meta:
        verbose_name = "Изображение"
        verbose_name_plural = "Изображения"

    def __str__(self):
        return self.title or self.image.name

class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = [
        ('клиент', 'Клиент'),
        ('инструктор', 'Инструктор'),
        ('менеджер', 'Менеджер'),
        ('админ', 'Админ'),
    ]
    name = models.CharField("Имя", max_length=45)
    surname = models.CharField("Фамилия", max_length=45)
    patronymic = models.CharField("Отчество", max_length=45, null=True, blank=True)
    email = models.EmailField("Email", unique=True)
    phone_number = models.CharField("Номер телефона" ,null=True, blank=True, max_length=17)
    role = models.CharField("Роль", max_length=10, default='клиент', choices=ROLE_CHOICES)
    date_of_birth = models.DateField(null=True, blank=True)
    avatar = models.ForeignKey(Img, on_delete=models.SET_NULL, null=True, blank=True, related_name='user_avatars')
    active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    objects = CustomUserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['name', 'surname']

    def clean(self):

        super().clean()


        if self.role == 'клиент':
            if not self.date_of_birth:
                raise ValidationError(
                    {'date_of_birth': 'Дата рождения является обязательным полем'}
                )
            if not self.phone_number:
                raise ValidationError(
                    {'phone_number': 'Номер телефона является обязательным полем'}
                )

    class Meta:
        verbose_name = "Пользователь"
        verbose_name_plural = "Пользователи"

    def __str__(self):
        return self.email

class InstructorProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, primary_key=True, related_name='instructor_profile')
    bio = models.TextField(null=True, blank=True)
    years_of_experience = models.PositiveSmallIntegerField()
    photo = models.ForeignKey(Img, on_delete=models.SET_NULL, null=True, blank=True)
    class Meta:
        verbose_name = "Профиль инструктора"
        verbose_name_plural = "Профили инструкторов"

    def __str__(self):
        return f"Профиль инструктора: {self.user.get_full_name()}"



class Qualification(models.Model):
    PROFESSIONAL_CHOICES = [('0', 'Любительский'), ('1', 'Профессиональный')]
    max_depth = models.PositiveSmallIntegerField("Максимальная глубина", unique=True)
    qualification_name = models.CharField("Название", max_length=255)
    professional = models.CharField("Профессиональность", max_length=1, choices=PROFESSIONAL_CHOICES)
    description = models.CharField("Описание", max_length=255)
    active = models.BooleanField("Активность", default=True)

    class Meta:
        verbose_name = "Диплом"
        verbose_name_plural = "Дипломы"

    def __str__(self):
        return self.qualification_name

class UserQualification(models.Model):
    STATUS_CHOICES = [('Проверен', 'Проверен'), ('На проверке', 'На проверке'), ('Отклонен', 'Отклонен')]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    qualification = models.ForeignKey(Qualification, on_delete=models.PROTECT)
    file = models.FileField(upload_to='user_qualifications/')
    date_uploaded = models.DateField(auto_now_add=True)
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, null=True, blank=True)

    class Meta:
        verbose_name = "Диплом пользователя"
        verbose_name_plural = "Дипломы пользователей"
        unique_together = ('user', 'qualification')

    def __str__(self):
        return f"Диплом пользователя: {self.user.email}, {self.qualification.qualification_name}"

class DocumentTemplate(models.Model):
    title = models.CharField("Название", max_length=255)
    description = models.TextField("Описание", null=True, blank=True)
    blank_file = models.FileField(upload_to='document_templates/')
    active = models.BooleanField("Активность", default=True)

    class Meta:
        verbose_name = "Шаблон документа"
        verbose_name_plural = "Шаблоны документов"

    def __str__(self):
        return self.title

class UserDocument(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    document_template = models.ForeignKey(DocumentTemplate, on_delete=models.PROTECT)
    file = models.FileField(upload_to='user_documents/')
    expiry_date = models.DateField("Срок действия")

    class Meta:
        verbose_name = "Документ пользователя"
        verbose_name_plural = "Документы пользователей"
    
    def __str__(self):
        return f"Документ пользователя: {self.user.email}, {self.document_template.title}"



class DiveSite(models.Model):
    DIFFICULTY_CHOICES = [('новичок', 'Новичок'), ('опытный', 'Опытный'), ('эксперт', 'Эксперт')]
    name = models.CharField("Название", max_length=255)
    description = models.TextField("Описание", null=True, blank=True)
    coordinates = models.CharField("Координаты", max_length=50, null=True, blank=True)
    max_depth = models.PositiveSmallIntegerField("Максимальная глубина", null=True, blank=True)
    difficulty = models.CharField("Сложность", max_length=10, choices=DIFFICULTY_CHOICES, null=True, blank=True)
    images = models.ManyToManyField(Img, blank=True)

    class Meta:
        verbose_name = "Место погружения"
        verbose_name_plural = "Места погружения"

    def __str__(self):
        return self.name

class Activity(models.Model):
    title = models.CharField("Название", max_length=255)
    description = models.TextField("Описание")
    price = models.DecimalField("Цена", max_digits=10, decimal_places=2)
    start_date = models.DateField("Дата начала")
    end_date = models.DateField("Дата окончания")
    active = models.BooleanField("Активность", default=True)
    max_people_count = models.PositiveSmallIntegerField()
    short_description = models.CharField(max_length=255, blank=True)
    suitable_for = models.CharField(max_length=255, blank=True)

    required_qualifications = models.ManyToManyField(Qualification, through='Requirement', blank=True)
    required_documents = models.ManyToManyField(DocumentTemplate, blank=True)
    images = models.ManyToManyField(Img, blank=True)
    dive_sites = models.ManyToManyField(DiveSite, blank=True)

    class Meta:
        verbose_name = "Мероприятие"
        verbose_name_plural = "Мероприятия"

    def __str__(self):
        return self.title

class Tour(models.Model):
    activity = models.OneToOneField(Activity, on_delete=models.CASCADE, primary_key=True)
    duration_including_the_trip = models.PositiveSmallIntegerField()
    necessary_equipment = models.ManyToManyField('EquipmentStock', blank=True)

    class Meta:
        verbose_name = "Тур"
        verbose_name_plural = "Туры"

    def __str__(self):
        return f"Тур: {self.activity.title}"

class Course(models.Model):
    activity = models.OneToOneField(Activity, on_delete=models.CASCADE, primary_key=True)
    awarded_qualification = models.ForeignKey(Qualification, on_delete=models.PROTECT)

    class Meta:
        verbose_name = "Курс"
        verbose_name_plural = "Курсы"

    def __str__(self):
        return f"Курс: {self.activity.title}"

class Requirement(models.Model):

    qualification = models.ForeignKey(Qualification, on_delete=models.PROTECT)
    activity = models.ForeignKey(Activity, on_delete=models.CASCADE)

    class Meta:
        verbose_name = "Требование"
        verbose_name_plural = "Требования"
        unique_together = ('qualification', 'activity')


class EquipmentType(models.Model):
    name = models.CharField("Название типа", max_length=100, unique=True)
    active = models.BooleanField("Активность", default=True)
    class Meta:
        verbose_name = "Тип снаряжения"
        verbose_name_plural = "Типы снаряжения"
        ordering = ['name']
    def __str__(self):
        return self.name
    

class Equipment(models.Model):
    title = models.CharField("Название", max_length=255)
    type = models.ForeignKey(EquipmentType, related_name='equipment_items', on_delete=models.PROTECT)
    image = models.ForeignKey(Img, on_delete=models.SET_NULL, null=True, blank=True)
    description = models.TextField("Описание")
    active = models.BooleanField("Активность", default=True)

    class Meta:
        verbose_name = "Снаряжение"
        verbose_name_plural = "Снаряжение"
        ordering = ['id']
    def __str__(self):
        return self.title


class Size(models.Model):
    equipment = models.ForeignKey('Equipment', on_delete=models.CASCADE)
    name = models.CharField("Название размера", max_length=20)

    class Meta:
        verbose_name = "Размер"
        verbose_name_plural = "Размеры (Справочник)"

        unique_together = ('equipment', 'name')

    def __str__(self):
        return f"{self.equipment.title} - {self.name}"


class SizeMeasurement(models.Model):
    
    size = models.ForeignKey('Size', on_delete=models.CASCADE)
    measurement_name = models.CharField("Название параметра", max_length=50)
    value_min = models.SmallIntegerField("Минимальное значение")
    value_max = models.SmallIntegerField("Максимальное значение")
    unit = models.CharField("Единица измерения", max_length=10)

    def __str__(self):
        return f"{self.size.name}: {self.measurement_name}"



class EquipmentStock(models.Model):
    image = models.ForeignKey(Img, on_delete=models.SET_NULL, null=True, blank=True)
    equipment = models.ForeignKey(Equipment, on_delete=models.CASCADE)
    size = models.ForeignKey('Size', on_delete=models.PROTECT)
    quantity = models.PositiveSmallIntegerField("Количество")
    rental_price = models.DecimalField("Цена аренды", max_digits=10, decimal_places=2)
    deposit = models.DecimalField("Залог", max_digits=10, decimal_places=2, null=True, blank=True)
    discounts = models.ManyToManyField('Discount', blank=True)

    class Meta:
        verbose_name = "Складская позиция"
        verbose_name_plural = "Складские позиции"

        unique_together = ('equipment', 'size')

    def __str__(self):
        return f"{self.equipment.title} ({self.size.name})"




class Discount(models.Model):
    percent = models.PositiveSmallIntegerField("Процент скидки", validators=[MinValueValidator(0), MaxValueValidator(100)])
    reasons_for_the_discount = models.TextField("Причины скидки")
    active = models.BooleanField("Активность", default=True)

    class Meta:
        verbose_name = "Скидка"
        verbose_name_plural = "Скидки"

    def __str__(self):
        return f"{self.percent}% - {self.reasons_for_the_discount[:30]}"

class RentedEquipment(models.Model):
    booking = models.ForeignKey('Booking', on_delete=models.CASCADE)
    equipment_stock = models.ForeignKey('EquipmentStock', on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField("Количество", validators=[MinValueValidator(1)])

    class Meta:
        verbose_name = "Арендованное снаряжение"
        verbose_name_plural = "Арендованное снаряжение"
        unique_together = ('booking', 'equipment_stock')

class Booking(models.Model):
    STATUS_CHOICES = [
        ('на проверке', 'На проверке'),          
        ('ожидает оплаты', 'Ожидает оплаты'),   
        ('отклонено', 'Отклонено'),               
        ('оплачено', 'Оплачено'),                
        ('завершено', 'Завершено'),
        ('отменено', 'Отменено'),
    ]
    activity = models.ForeignKey(Activity, on_delete=models.PROTECT)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True)
    booking_date = models.DateTimeField(auto_now_add=True)
    booking_for_date = models.DateTimeField()
    total_price = models.DecimalField(max_digits=10, decimal_places=2)  
    status = models.CharField(
        max_length=20, 
        choices=STATUS_CHOICES, 
        default='на проверке'  
    )
    number_of_people = models.PositiveSmallIntegerField()
    rejection_reason = models.TextField(
        'Причина отклонения', 
        blank=True, 
        null=True,
        help_text='Заполняется при отклонении заявки'
    )
    payment_deadline = models.DateTimeField(
        'Срок оплаты',
        blank=True,
        null=True,
        help_text='Дата до которой нужно оплатить'
    )
    guest_name = models.CharField(max_length=255, null=True, blank=True)
    guest_email = models.CharField(max_length=255, null=True, blank=True)
    guest_phone = models.CharField(max_length=50, null=True, blank=True)
    rented_equipment = models.ManyToManyField(
        'EquipmentStock',
        through='RentedEquipment',
        blank=True
    )
    discounts = models.ManyToManyField(Discount, blank=True)
    instructors = models.ManyToManyField(InstructorProfile, blank=True)
    def __str__(self):
        return f"Бронь #{self.id} - {self.activity.title}"
    class Meta:
        verbose_name = 'Бронирование'
        verbose_name_plural = 'Бронирования'
        ordering = ['-booking_date']

class BookingDocument(models.Model):
    STATUS_CHOICES = [('на проверке', 'На проверке'), ('одобрен', 'Одобрен'), ('отклонен', 'Отклонен')]
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE)
    document_template = models.ForeignKey(DocumentTemplate, on_delete=models.SET_NULL, null=True, blank=True)
    title = models.CharField("Название", max_length=255)
    file = models.FileField("URL документа")
    upload_date = models.DateField(auto_now_add=True)
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='на проверке')

    class Meta:
        verbose_name = "Документ бронирования"
        verbose_name_plural = "Документы бронирования"
        ordering = ['-upload_date']



class Souvenir(models.Model):
    title = models.CharField("Название", max_length=255)
    description = models.CharField("Описание", max_length=255)
    price = models.DecimalField("Цена", max_digits=10, decimal_places=2)
    color = models.CharField("Цвет", max_length=45, null=True, blank=True)
    age_limit = models.PositiveSmallIntegerField("Возрастное ограничение")
    availability = models.SmallIntegerField("Количество на складе")
    images = models.ManyToManyField(Img, blank=True)

    class Meta:
        verbose_name = "Сувенир"
        verbose_name_plural = "Сувениры"

    def __str__(self):
        return self.title

class Order(models.Model):
    STATUS_CHOICES = [('заказан', 'Заказан'), ('ожидает', 'Ожидает'), ('выдан', 'Выдан'), ('отменен', 'Отменен')]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    total_cost = models.DecimalField(max_digits=10, decimal_places=2)
    order_status = models.CharField(max_length=10, choices=STATUS_CHOICES, null=True, blank=True)
    discounts = models.ManyToManyField(Discount, blank=True)

    class Meta:
        verbose_name = "Заказ"
        verbose_name_plural = "Заказы"
        ordering = ['-total_cost']

class OrderDetail(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE)
    souvenir = models.ForeignKey(Souvenir, on_delete=models.PROTECT)
    souvenir_count = models.PositiveSmallIntegerField()

    class Meta:
        unique_together = ('order', 'souvenir')
        verbose_name = "Позиция заказа"
        verbose_name_plural = "Позиции заказов"

class News(models.Model):
    title = models.CharField("Название", max_length=255)
    content = models.TextField("Контент")
    date_of_publication = models.DateField("Дата публикации")
    images = models.ManyToManyField(Img, blank=True)
    active = models.BooleanField("Активность", default=True)

    class Meta:
        verbose_name = "Новость"
        verbose_name_plural = "Новости"
        ordering = ['-date_of_publication']

    def __str__(self):
        return self.title

class Review(models.Model):
    STATUS_CHOICES = [('на модерации', 'На модерации'), ('опубликован', 'Опубликован'), ('отклонен', 'Отклонен')]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    when_written = models.DateField(auto_now_add=True)
    content = models.TextField(null=True, blank=True)
    rating = models.DecimalField(max_digits=2, decimal_places=1, validators=[MinValueValidator(0), MaxValueValidator(5)])
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='на модерации')
    topic = models.CharField(max_length=255, null=True, blank=True)

    class Meta:
        verbose_name = "Отзыв"
        verbose_name_plural = "Отзывы"
        ordering = ['-when_written']

    def __str__(self):
        return f"Отзыв от {self.user.email} на тему '{self.topic}'"