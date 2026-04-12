import json
from django.forms import ValidationError
from django.views.decorators.csrf import csrf_exempt
from django.db import IntegrityError, transaction
from .models import Activity, Course, Discount, DocumentTemplate, EquipmentType, News, Qualification, Tour, Equipment, EquipmentStock, SizeMeasurement, \
    Booking, RentedEquipment, Review, Souvenir, Order, OrderDetail, BookingDocument, UserDocument, UserQualification
from .forms import UserRegisterForm, ActivityForm, BookingForm, ReviewForm, OrderForm
from django.contrib.auth import login, logout, authenticate
from django.http import JsonResponse, RawPostDataException
from django.shortcuts import get_object_or_404
from django.core.paginator import Paginator, EmptyPage
from .services import check_activity_availability, check_equipment_availability
from decimal import Decimal


@csrf_exempt
def user_register_view(request):
    if request.user.is_authenticated:
        return JsonResponse({'error': 'Вы уже авторизованы'}, status=403)

    if request.method != 'POST':
        return JsonResponse({'error': 'Метод POST обязателен'}, status=405)

    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Невалидный JSON'}, status=400)

    form = UserRegisterForm(data)

    if form.is_valid():
        try:
            user = form.save()
            login(request, user)

            response_data = {
                'id': user.id,
                'email': user.email,
                'name': user.name,
            }
            return JsonResponse(response_data, status=201)
        except IntegrityError:
            return JsonResponse({'error': {'email': ['Пользователь с таким email уже существует']}}, status=400)
    else:
        return JsonResponse({'errors': form.errors}, status=400)


@csrf_exempt
def login_view(request):
    if request.user.is_authenticated:
        return JsonResponse({'error': 'Вы уже авторизованы'}, status=403)

    if request.method != 'POST':
        return JsonResponse({'error': 'Метод POST обязателен'}, status=405)

    try:
        data = json.loads(request.body)
        email = data.get('email')
        password = data.get('password')
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Некорректные данные'}, status=400)

    user = authenticate(request, username=email, password=password)

    if user is not None:
        login(request, user)

        response_data = {
            'id': user.id,
            'email': user.email,
        }
        return JsonResponse(response_data, status=200)
    else:
        return JsonResponse({'error': 'Неверный email или пароль'}, status=400)


@csrf_exempt
def logout_view(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Метод POST обязателен'}, status=405)
    logout(request)

    return JsonResponse({'success': 'Вы успешно вышли из системы.'}, status=200)


@csrf_exempt
def activity_list_view(request):
    if request.method != 'GET':
        return JsonResponse({'error': 'Метод GET обязателен'}, status=405)

    activities_queryset = Activity.objects.filter(active=True) \
        .select_related('tour', 'course') \
        .prefetch_related('required_qualifications', 'images')

    page_number = request.GET.get('page', 1)
    limit = request.GET.get('limit', 3)

    paginator = Paginator(activities_queryset, limit, 2)

    try:
        page_obj = paginator.page(page_number)
    except EmptyPage:
        return JsonResponse({
            'count': paginator.count,
            'results': []
        })

    results_data = []

    for activity in page_obj.object_list:

        activity_data = {
            'id': activity.id,
            'title': activity.title,
            'suitable_for': activity.suitable_for,
            'short_description': activity.short_description,
            'price': activity.price,
            'active': activity.active,
            'max_people_count': activity.max_people_count,
        }

        activity_data['images'] = [
            {'url': img.image.url, 'title': img.title}
            for img in activity.images.all()
        ]

        if hasattr(activity, 'tour'):
            activity_data['type'] = 'tour'
            activity_data['details'] = {
                'duration_including_the_trip': activity.tour.duration_including_the_trip,
            }
        elif hasattr(activity, 'course'):
            activity_data['type'] = 'course'
            activity_data['details'] = {
                'awarded_qualification': activity.course.awarded_qualification.qualification_name,
            }

        results_data.append(activity_data)

    final_response = {
        'count': paginator.count,
        'num_pages': paginator.num_pages,
        'results': results_data
    }

    return JsonResponse(final_response, safe=False)


@csrf_exempt
def activity_create_view(request):
    if not request.user.is_authenticated or not request.user.is_staff:
        return JsonResponse({'error': 'Доступ запрещен'}, status=403)

    if request.method != 'POST':
        return JsonResponse({'error': 'Метод POST обязателен'}, status=405)

    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Невалидный JSON'}, status=400)

    form = ActivityForm(data)

    if form.is_valid():
        try:
            with transaction.atomic():
                cleaned_data = form.cleaned_data
                activity_data = {
                    'title': cleaned_data['title'],
                    'description': cleaned_data['description'],
                    'price': cleaned_data['price'],
                    'start_date': cleaned_data['start_date'],
                    'end_date': cleaned_data['end_date'],
                    'active': cleaned_data['active'],
                    'max_people_count': cleaned_data['max_people_count'],
                    'short_description': cleaned_data['short_description'],
                    'suitable_for': cleaned_data['suitable_for'],
                }

                activity = Activity.objects.create(**activity_data)

                if cleaned_data['type'] == 'tour':
                    Tour.objects.create(
                        activity=activity,
                        duration_including_the_trip=cleaned_data['duration_including_the_trip']
                    )
                elif cleaned_data['type'] == 'course':

                    Course.objects.create(
                        activity=activity,
                        awarded_qualification=cleaned_data['awarded_qualification']
                    )

                if cleaned_data.get('images'):
                    activity.images.set(cleaned_data['images'])
                if cleaned_data.get('dive_sites'):
                    activity.dive_sites.set(cleaned_data['dive_sites'])
                if cleaned_data.get('required_qualifications'):
                    activity.required_qualifications.set(cleaned_data['required_qualifications'])
                if cleaned_data.get('required_documents'):
                    activity.required_documents.set(cleaned_data['required_documents'])

        except Exception as e:
            return JsonResponse({'error': f'Ошибка при сохранении: {e}'}, status=500)

        return JsonResponse({'message': 'Мероприятие успешно создано', 'id': activity.id}, status=201)
    else:
        return JsonResponse({'errors': form.errors}, status=400)


@csrf_exempt
def activity_detail_view(request, pk):
    activity = get_object_or_404(
        Activity.objects.select_related('tour', 'course'),
        pk=pk
    )
    if request.method == 'GET':

        activity_data = {
            'id': activity.id,
            'title': activity.title,
            'description': activity.description,
            'price': activity.price,
            'start_date': activity.start_date,
            'end_date': activity.end_date,
            'max_people_count': activity.max_people_count,
            'suitable_for': activity.suitable_for,
            
        }
        necessary_types = []
        if hasattr(activity, 'tour'):
            activity_data['type'] = 'tour'
            activity_data['details'] = {
                'duration_including_the_trip': activity.tour.duration_including_the_trip,
            }
            items = activity.tour.necessary_equipment.select_related('equipment__type').all()
            necessary_types = list(set(i.equipment.type.name for i in items))

        elif hasattr(activity, 'course'):
            activity_data['type'] = 'course'
            activity_data['details'] = {
                'awarded_qualification_id': activity.course.awarded_qualification.id,
                'awarded_qualification_name': activity.course.awarded_qualification.qualification_name,
            }
        activity_data['necessary_gear_types'] = necessary_types  
        activity_data['images'] = [
            {'url': img.image.url, 'title': img.title}
            for img in activity.images.all()
        ]
        activity_data['dive_sites'] = [
            {'id': site.id, 'name': site.name, 'max_depth': site.max_depth}
            for site in activity.dive_sites.all()
        ]
        activity_data['required_documents'] = [
            {
                'id': doc.id,
                'title': doc.title,
                'description': doc.description,
                'template_url': doc.blank_file.url if doc.blank_file else None
            }
            for doc in activity.required_documents.all()
        ]
        activity_data['required_qualifications'] = [
            {
                'id': qual.id,
                'name': qual.qualification_name,
                'depth': qual.max_depth
            }
            for qual in activity.required_qualifications.all()
        ]
        return JsonResponse(activity_data, status=200)

    if request.method == 'PATCH':
        if not request.user.is_authenticated or not request.user.is_staff:
            return JsonResponse({'error': 'Доступ запрещен'}, status=403)

        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'error': 'Невалидный JSON'}, status=400)

        for key, value in data.items():
            setattr(activity, key, value)

        ALLOWED_UPDATE_FIELDS = [
            'title', 'description', 'price', 'start_date', 'end_date',
            'active', 'max_people_count', 'short_description', 'suitable_for'
        ]

        for key, value in data.items():
            if key in ALLOWED_UPDATE_FIELDS:
                setattr(activity, key, value)

        try:
            activity.full_clean()
            activity.save(update_fields=data.keys())
        except ValidationError as e:
            return JsonResponse({'errors': e.message_dict}, status=400)

        return JsonResponse({'message': 'Мероприятие успешно обновлено', 'id': activity.id})

    elif request.method == 'DELETE':
        if not request.user.is_authenticated or not request.user.is_staff:
            return JsonResponse({'error': 'Доступ запрещен'}, status=403)

        activity.delete()

        return JsonResponse({}, status=204)

    else:
        return JsonResponse({'error': f'Метод {request.method} не разрешен'}, status=405)


@csrf_exempt
def equipment_list_view(request):
    if request.method != 'GET':
        return JsonResponse({'error': 'Метод GET обязателен'}, status=405)

    equipment = Equipment.objects.filter(active=True).select_related('type')
    
    data = [
        {
            'id': e.id,
            'title': e.title,
            'type': e.type.name,
            'type_id': e.type.id,  
            'description': e.description,
            'equipment_detail_view_image': e.image.image.url if e.image and e.image.image else None
        }
        for e in equipment
    ]
    return JsonResponse(data, safe=False)


@csrf_exempt
def equipment_detail_view(request, pk):
    equipment = get_object_or_404(
        Equipment.objects.select_related('type').prefetch_related('equipmentstock_set__size__sizemeasurement_set'),
        pk=pk
    )
    
    if request.method == 'GET':
        stock_data = []
        for stock in equipment.equipmentstock_set.all():
            measurements = [
                {
                    'name': m.measurement_name,
                    'min': m.value_min,
                    'max': m.value_max,
                    'unit': m.unit
                }
                for m in stock.size.sizemeasurement_set.all()
            ]
            
            stock_data.append({
                'id': stock.id,
                'size': stock.size.name,
                'quantity': stock.quantity,
                'rental_price': float(stock.rental_price),
                'equipment_detail_view_image': stock.image.image.url if stock.image and stock.image.image else None,
                'deposit': float(stock.deposit) if stock.deposit else 0,
                'measurements': measurements
            })
        
        response_data = {
            'id': equipment.id,
            'title': equipment.title,
            'type': equipment.type.name, 
            'type_id': equipment.type.id,  
            'description': equipment.description,
            'equipment_detail_view_image': equipment.image.image.url if equipment.image and equipment.image.image else None,
            'stock': stock_data
        }
        return JsonResponse(response_data)


@csrf_exempt
def discount_list_view(request):
    if request.method != 'GET':
        return JsonResponse({'error': 'Метод GET обязателен'}, status=405)
    all_discount = Discount.objects.filter(active=True)
    response_data = [
        {
            'id': item.id,
            'percent': item.percent,
            'reasons_for_the_discount': item.reasons_for_the_discount
        }
        for item in all_discount
    ]

    return JsonResponse(response_data, safe=False)


@csrf_exempt
def discount_detail_view(request, pk):
    discount_item = get_object_or_404(Discount, pk=pk, active=True)
    response_data = {
        'id': discount_item.id,
        'percent': discount_item.percent,
        'reasons_for_the_discount': discount_item.reasons_for_the_discount
    }

    return JsonResponse(response_data, safe=False)


@csrf_exempt
def news_list_view(request):
    if request.method != 'GET':
        return JsonResponse({'error': 'Метод GET обязателен'}, status=405)
    
    news_queryset = News.objects.filter(active=True).order_by('-date_of_publication').prefetch_related('images')
    page_number = request.GET.get('page', 1)
    limit = request.GET.get('limit', 6)  
    
    paginator = Paginator(news_queryset, limit)
    
    try:
        page_obj = paginator.page(page_number)
    except EmptyPage:
        return JsonResponse({
            'count': paginator.count,
            'num_pages': paginator.num_pages,
            'results': []
        })
    
    results_data = [
        {
            'id': news.id,
            'title': news.title,
            'content': news.content,
            'date_of_publication': news.date_of_publication.strftime('%Y-%m-%d'),
            'images': [img.image.url for img in news.images.all()]
        }
        for news in page_obj.object_list
    ]
    
    return JsonResponse({
        'count': paginator.count,  
        'num_pages': paginator.num_pages,  
        'current_page': page_obj.number,  
        'results': results_data
    })


@csrf_exempt
def news_detail_view(request, pk):
    news_item = get_object_or_404(News, pk=pk, active=True)
    response_data = {
        'id': news_item.id,
        'title': news_item.title,
        'content': news_item.content,
        'date_of_publication': news_item.date_of_publication,
        'images': [img.image.url for img in news_item.images.all()]
    }

    return JsonResponse(response_data, safe=False)


@csrf_exempt
def review_list_view(request):
    if request.method != 'GET':
        return JsonResponse({'error': 'Метод GET обязателен'}, status=405)
    
    reviews_queryset = Review.objects.filter(status='опубликован').select_related('user').order_by('-when_written')
    
    page_number = request.GET.get('page', 1)
    limit = request.GET.get('limit', 9)  
    
    paginator = Paginator(reviews_queryset, limit)
    
    try:
        page_obj = paginator.page(page_number)
    except EmptyPage:
        return JsonResponse({
            'count': paginator.count,
            'num_pages': paginator.num_pages,
            'results': []
        })
    
    results_data = [
        {
            'id': review.id,
            'user': {
                'name': review.user.name,
                'surname': review.user.surname
            },
            'topic': review.topic,
            'content': review.content,
            'rating': float(review.rating),
            'when_written': review.when_written.strftime('%Y-%m-%d')
        }
        for review in page_obj.object_list
    ]
    
    return JsonResponse({
        'count': paginator.count,
        'num_pages': paginator.num_pages,
        'current_page': page_obj.number,
        'results': results_data
    })


@csrf_exempt
def review_detail_view(request, pk):
    review_item = get_object_or_404(Review, pk=pk)

    if review_item.status != 'опубликован' and review_item.user != request.user and not request.user.is_staff:
        return JsonResponse({'error': 'Отзыв находится на модерации'}, status=403)

    response_data = {
        'user': {'id': review_item.user.id, 'name': f"{review_item.user.name} {review_item.user.surname}"},
        'when_written': review_item.when_written,
        'content': review_item.content,
        'rating': review_item.rating,
        'topic': review_item.topic,

        'status': review_item.status if request.user == review_item.user or request.user.is_staff else None
    }

    return JsonResponse(response_data)


@csrf_exempt
def review_create_view(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Только авторизованные пользователи могут оставлять отзывы'}, status=401)

    if request.method != 'POST':
        return JsonResponse({'error': 'Метод POST обязателен'}, status=405)

    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Невалидный JSON'}, status=400)

    form = ReviewForm(data)
    if form.is_valid():

        review = form.save(commit=False)

        review.user = request.user
        review.status = 'на модерации'
        review.save()

        return JsonResponse({'message': 'Спасибо, ваш отзыв отправлен на модерацию!'}, status=201)
    else:
        return JsonResponse({'errors': form.errors}, status=400)

@csrf_exempt
def booking_create_view(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Метод POST обязателен'}, status=405)

    try:
        if request.content_type.startswith('multipart/form-data'):
            data_raw = request.POST.get('data')
            if not data_raw:
                return JsonResponse({'error': 'Поле "data" не найдено в FormData'}, status=400)
            data = json.loads(data_raw)
        else:
            data = json.loads(request.body)
            
    except (json.JSONDecodeError, TypeError, RawPostDataException) as e:
        return JsonResponse({'error': f'Невалидный формат данных: {str(e)}'}, status=400)

    form = BookingForm(data, request=request)

    if form.is_valid():
        cleaned_data = form.cleaned_data
        try:

            activity = cleaned_data['activity_id']
            booking_date = cleaned_data['booking_for_date']
            number_of_people = cleaned_data['number_of_people']

            rented_equipment_list = cleaned_data.get('rented_equipment', [])

            if not check_activity_availability(activity, booking_date, number_of_people):
                return JsonResponse({'error': 'На выбранную дату/время нет достаточного количества свободных мест.'},
                                    status=400)

            is_available, error_message = check_equipment_availability(rented_equipment_list, booking_date)
            if not is_available:
                return JsonResponse({'error': error_message}, status=400)

            for item in rented_equipment_list:
                stock_obj = item['stock_obj']
                requested_quantity = item['quantity']
                if stock_obj.quantity < requested_quantity:
                    return JsonResponse({
                        'error': f"Недостаточное количество '{stock_obj}' на складе. Доступно: {stock_obj.quantity}, запрошено: {requested_quantity}."
                    }, status=400)

            total_price = activity.price * number_of_people

            for item in rented_equipment_list:
                total_price += item['stock_obj'].rental_price * item['quantity']

            if cleaned_data.get('discount_ids'):
                total_discount_percent = sum(d.percent for d in cleaned_data['discount_ids'])
                if total_discount_percent > 100: total_discount_percent = 100
                total_price = total_price * (1 - total_discount_percent / 100)

        except Exception as e:
            return JsonResponse({'error': f'Ошибка на этапе проверки: {e}'}, status=400)

        try:
            with transaction.atomic():
                booking_data = {
                    'activity': activity,
                    'booking_for_date': cleaned_data['booking_for_date'],
                    'number_of_people': cleaned_data['number_of_people'],
                    'total_price': total_price,
                    'status': 'ожидает',
                }

                if request.user.is_authenticated:
                    booking_data['user'] = request.user
                else:
                    booking_data['guest_name'] = cleaned_data['guest_name']
                    booking_data['guest_email'] = cleaned_data['guest_email']
                    booking_data['guest_phone'] = cleaned_data['guest_phone']

                new_booking = Booking.objects.create(**booking_data)

                for item in rented_equipment_list:
                    RentedEquipment.objects.create(
                        booking=new_booking,
                        equipment_stock=item['stock_obj'],
                        quantity=item['quantity']
                    )

                if cleaned_data.get('discount_ids'):
                    new_booking.discounts.set(cleaned_data['discount_ids'])

                if request.FILES:
                    for file_key in request.FILES:
                        file = request.FILES[file_key]
                        display_title = "Документ клиента" if "guest" in file_key else "Документ для скидки"
                        BookingDocument.objects.create(
                            booking=new_booking,
                            title=f"{display_title} ({file.name})",
                            file=file
                        )
        except Exception as e:
            return JsonResponse({'error': f'Ошибка при сохранении в БД: {e}'}, status=500)

        return JsonResponse({'message': 'Бронирование успешно создано', 'id': new_booking.id}, status=201)
    else:
        return JsonResponse({'errors': form.errors}, status=400)


@csrf_exempt
def profile_full_view(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Пользователь не авторизован'}, status=401)

    user = request.user
    bookings = Booking.objects.filter(user=user).exclude(status='отменено').prefetch_related('rented_equipment', 'activity')
    bookings_data = []
    for b in bookings:
        equipment_names = [f"{re.equipment_stock.equipment.title}" for re in b.rentedequipment_set.all()]
        composition = ", ".join(equipment_names) + f", Тур '{b.activity.title}'"

        bookings_data.append({
            'id': b.id,
            'title': b.activity.title,
            'date': b.booking_for_date.strftime('%d.%m.%Y'),
            'time': b.booking_for_date.strftime('%H:%M'),
            'status': b.status,
            'total_price': float(b.total_price),
            'composition': composition
        })

    quals = user.userqualification_set.all()
    docs = user.userdocument_set.all()
    reviews = Review.objects.filter(user=user)
    orders = Order.objects.filter(user=user).prefetch_related('orderdetail_set__souvenir')
    response_data = {
        'user_info': {
            'id': user.id,
            'full_name': f"{user.surname} {user.name} {user.patronymic or ''}",
            'email': user.email,
            'phone': user.phone_number,
            'birth_date': user.date_of_birth.strftime('%Y-%m-%d') if user.date_of_birth else None,
            'avatar': user.avatar.image.url if user.avatar and user.avatar.image else None
        },
        'bookings': bookings_data,
        'qualifications': [
            {
                'id': q.id, 
                'name': q.qualification.qualification_name, 
                'file': q.file.url if q.file else None, 
                'status': q.status
            }
            for q in quals
        ],
        'documents': [
            {
                'id': d.id, 
                'title': d.document_template.title, 
                'file': d.file.url if d.file else None, 
                'expiry': d.expiry_date
            }
            for d in docs
        ],
        'reviews': [
            {'topic': r.topic, 'content': r.content, 'status': r.status, 'rating': float(r.rating)}
            for r in reviews
        ],
        'orders': [  
        {
            'id': o.id,
            'order_status': o.order_status,
            'total_cost': float(o.total_cost),
            'order_details': [
                {
                    'souvenir': {
                        'id': d.souvenir.id,
                        'title': d.souvenir.title,
                        'price': float(d.souvenir.price)
                    },
                    'souvenir_count': d.souvenir_count
                }for d in o.orderdetail_set.all()]}
        for o in orders
    ]
    }
    return JsonResponse(response_data)


@csrf_exempt
def profile_booking(request):
    if request.method != 'GET':
        return JsonResponse({'error': 'Метод GET обязателен'}, status=405)
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Пользователь не авторизован'}, status=401)
    
    user_bookings = Booking.objects.filter(user=request.user)  
    
    response_data = [
        {
            'id': booking.id,
            'activity': {'id': booking.activity.id, 'title': booking.activity.title},
            'booking_for_date': booking.booking_for_date,
            'number_of_people': booking.number_of_people,
            'total_price': booking.total_price,
            'status': booking.status
        }
        for booking in user_bookings
    ]
    return JsonResponse(response_data, safe=False)


@csrf_exempt
def profile_order_view(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Пользователь не авторизован'}, status=401)

    user_orders = request.user.order_set.prefetch_related('discounts', 'orderdetail_set__souvenir').all()

    response_data = [
        {
            'id': order.id,
            'total_cost': order.total_cost,
            'order_status': order.order_status,
            'discounts': [{'percent': d.percent} for d in order.discounts.all()],
            'order_details': [
                {
                    'souvenir_count': detail.souvenir_count,
                    'souvenir': {
                        'id': detail.souvenir.id,
                        'title': detail.souvenir.title,
                        'price': detail.souvenir.price
                    }
                }
                for detail in order.orderdetail_set.all()
            ]
        }
        for order in user_orders
    ]

    return JsonResponse(response_data, safe=False)


@csrf_exempt
def order_create_view(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Только авторизованные пользователи могут создавать заказы'}, status=401)

    if request.method != 'POST':
        return JsonResponse({'error': 'Метод POST обязателен'}, status=405)

    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Невалидный JSON'}, status=400)

    form = OrderForm(data)

    if form.is_valid():
        cleaned_data = form.cleaned_data
        souvenir_list = cleaned_data.get('souvenirs', [])
        discounts = cleaned_data.get('discount_ids', [])

        total_cost = 0
        for item in souvenir_list:
            total_cost += item['souvenir_obj'].price * item['quantity']

        if discounts:
            total_discount_percent = sum(d.percent for d in discounts)
            if total_discount_percent > 100:
                total_discount_percent = 100
            discount_multiplier = Decimal('1') - (Decimal(total_discount_percent) / Decimal('100'))
            total_cost = total_cost * discount_multiplier

        try:
            with transaction.atomic():

                new_order = Order.objects.create(
                    user=request.user,
                    total_cost=total_cost,
                    order_status='заказан'
                )

                if discounts:
                    new_order.discounts.set(discounts)

                for item in souvenir_list:
                    souvenir = item['souvenir_obj']
                    quantity = item['quantity']

                    OrderDetail.objects.create(
                        order=new_order,
                        souvenir=souvenir,
                        souvenir_count=quantity
                    )

                    souvenir.availability -= quantity
                    souvenir.save(update_fields=['availability'])

        except Exception as e:
            return JsonResponse({'error': f'Внутренняя ошибка при создании заказа: {e}'}, status=500)

        return JsonResponse({'message': 'Заказ успешно создан!', 'order_id': new_order.id}, status=201)
    else:
        return JsonResponse({'errors': form.errors}, status=400)


@csrf_exempt
def booking_cancel_view(request, pk):
    if request.method != 'POST':
        return JsonResponse({'error': 'Метод POST обязателен'}, status=405)

    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Только авторизованные пользователи могут отменять бронирование'}, status=401)

    booking = get_object_or_404(Booking, pk=pk, user=request.user)

    if booking.status in ['завершено', 'отменено']:
        return JsonResponse({'error': 'Нельзя отменить эту бронь'}, status=400)

    booking.status = 'отменено'
    booking.save()

    return JsonResponse({'message': 'Бронирование отменено'})

@csrf_exempt
def souvenir_list_view(request):
    if request.method != 'GET':
        return JsonResponse({'error': 'Метод GET обязателен'}, status=405)
        
    souvenirs_queryset = Souvenir.objects.filter(availability__gt=0).prefetch_related('images')
    
    page_number = request.GET.get('page', 1)
    limit = request.GET.get('limit', 12)  
    
    paginator = Paginator(souvenirs_queryset, limit)
    
    try:
        page_obj = paginator.page(page_number)
    except EmptyPage:
        return JsonResponse({
            'count': paginator.count,
            'num_pages': paginator.num_pages,
            'results': []
        })
    
    results_data = [
        {
            'id': s.id,
            'title': s.title,
            'description': s.description,
            'price': float(s.price),
            'availability': s.availability,
            'images': [img.image.url for img in s.images.all()]
        }
        for s in page_obj.object_list
    ]
    
    return JsonResponse({
        'count': paginator.count,
        'num_pages': paginator.num_pages,
        'current_page': page_obj.number,
        'results': results_data
    })

@csrf_exempt
def souvenir_detail_view(request, pk):
    souvenir = get_object_or_404(Souvenir, pk=pk)

    response_data = {
        'id': souvenir.id,
        'title': souvenir.title,
        'description': souvenir.description,
        'price': float(souvenir.price),
        'availability': souvenir.availability,
        'images': [img.image.url for img in souvenir.images.all()],
        'color': souvenir.color,
        'age_limit': souvenir.age_limit
    }

    return JsonResponse(response_data)  

@csrf_exempt
def profile_update_view(request):
    if request.method == 'POST':
        if not request.user.is_authenticated:
            return JsonResponse({'error': 'Пользователь не авторизован'}, status=401)
        
        user = request.user
        data = request.POST

        user.name = data.get('name', user.name)
        user.surname = data.get('surname', user.surname)
        user.patronymic = data.get('patronymic', user.patronymic)
        user.phone_number = data.get('phone_number', user.phone_number)
        user.email = data.get('email', user.email)
        user.date_of_birth = data.get('birth_date', user.date_of_birth)

        if 'avatar' in request.FILES:
            new_avatar_file = request.FILES['avatar']
            from .models import Img
            avatar_obj = Img.objects.create(
                image=new_avatar_file,
                type='avatar',
                title=f"Avatar for {user.email}"
            )
            user.avatar = avatar_obj

        user.save()
        return JsonResponse({'message': 'Успешно обновлено'})
    
@csrf_exempt
def qualification_list_view(request):
    quals = Qualification.objects.filter(active=True)
    data = [{'id': q.id, 'name': q.qualification_name} for q in quals]
    return JsonResponse(data, safe=False)

@csrf_exempt
def upload_qualification_view(request):
    if request.method == 'POST':
        if not request.user.is_authenticated:
            return JsonResponse({'error': 'Авторизуйтесь'}, status=401)
        
        user = request.user
        file = request.FILES.get('file')
        qual_id = request.POST.get('qualification_id')

        if not file or not qual_id:
            return JsonResponse({'error': 'Файл и тип диплома обязательны'}, status=400)

        try:
            qual_obj = Qualification.objects.get(id=qual_id)
            user_qual, created = UserQualification.objects.update_or_create(
                user=user,
                qualification=qual_obj,
                defaults={
                    'file': file,
                    'status': 'На проверке'
                }
            )
            
            return JsonResponse({'message': 'Диплом успешно загружен и отправлен на проверку'})
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
        
@csrf_exempt
def upload_user_document_view(request):
    if request.method == 'POST':
        if not request.user.is_authenticated:
            return JsonResponse({'error': 'Авторизуйтесь'}, status=401)
        
        user = request.user
        file = request.FILES.get('file')
        template_id = request.POST.get('template_id')
        expiry_date = request.POST.get('expiry_date') 

        try:
            template = DocumentTemplate.objects.get(id=template_id)
            UserDocument.objects.create(
                user=user,
                document_template=template,
                file=file,
                expiry_date=expiry_date
            )
            return JsonResponse({'message': 'Документ успешно сохранен в профиле'})
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
        
@csrf_exempt
def document_template_list_view(request):
    templates = DocumentTemplate.objects.filter(active=True)
    data = [
        {
            'id': t.id, 
            'title': t.title, 
            'description': t.description,
            'blank_url': t.blank_file.url if t.blank_file else None
        } for t in templates
    ]
    return JsonResponse(data, safe=False)


@csrf_exempt
def equipment_type_list_view(request):
    if request.method != 'GET':
        return JsonResponse({'error': 'Метод GET обязателен'}, status=405)
    
    types = EquipmentType.objects.filter(active=True)
    
    data = [
        {
            'id': t.id,
            'name': t.name,
            'equipment_count': t.equipment_items.filter(active=True).count()
        }
        for t in types
    ]
    return JsonResponse(data, safe=False)
 
 

@csrf_exempt
def equipment_by_type_view(request, type_id):
    if request.method != 'GET':
        return JsonResponse({'error': 'Метод GET обязателен'}, status=405)
    
    equipment_type = get_object_or_404(EquipmentType, pk=type_id, active=True)
    equipment = Equipment.objects.filter(type=equipment_type, active=True)
    
    data = {
        'type': {
            'id': equipment_type.id,
            'name': equipment_type.name,
        },
        'equipment': [
            {
                'id': e.id,
                'title': e.title,
                'description': e.description
            }
            for e in equipment
        ]
    }
    return JsonResponse(data)

