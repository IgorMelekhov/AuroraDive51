from django.db.models import Sum
from .models import Booking, RentedEquipment

def check_activity_availability(activity, booking_start_time, number_of_people):
    
    existing_bookings_on_day = Booking.objects.filter(
        activity=activity,
        booking_for_date__date=booking_start_time.date() 
    ).exclude(status='отменено')

    
    
    conflicting_bookings = []
    for booking in existing_bookings_on_day:
        if booking.booking_for_date.hour == booking_start_time.hour and \
           booking.booking_for_date.minute == booking_start_time.minute:
            conflicting_bookings.append(booking)

    
    taken_seats = sum(b.number_of_people for b in conflicting_bookings)
    
    
    available_seats = activity.max_people_count - taken_seats
    
    
    return available_seats >= number_of_people


def check_equipment_availability(rented_equipment_list, booking_date):
    
    for item in rented_equipment_list:
        stock_obj = item['stock_obj']
        requested_quantity = item['quantity']
        
        conflicting_rentals = RentedEquipment.objects.filter(
            equipment_stock=stock_obj,
            booking__booking_for_date__date=booking_date.date(),
            booking__status__in=['ожидает', 'подтверждено']
        )
        
        
        rented_quantity = conflicting_rentals.aggregate(total=Sum('quantity'))['total'] or 0
        available_quantity = stock_obj.quantity - rented_quantity
        
        if available_quantity < requested_quantity:
            error_message = (
                f"Недостаточное количество '{stock_obj}' на складе на указанное время. "
                f"Доступно: {available_quantity}, запрошено: {requested_quantity}."
            )
            return False, error_message
            
    return True, None