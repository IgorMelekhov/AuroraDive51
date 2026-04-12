from django.db.models.signals import pre_save, post_delete, pre_delete
from django.dispatch import receiver
from django.db.models import F 
from .models import Order

@receiver(pre_save, sender=Order)
def restore_stock_on_order_cancellation(sender, instance, **kwargs):
    
    if instance.pk is None:
        return

    try:
        
        old_order = Order.objects.get(pk=instance.pk)
    except Order.DoesNotExist:
        return 

    
    if old_order.order_status != 'отменен' and instance.order_status == 'отменен':
        
        for detail in instance.orderdetail_set.all():
            souvenir = detail.souvenir
            
            
            souvenir.availability = F('availability') + detail.souvenir_count
            souvenir.save(update_fields=['availability'])
            
@receiver(pre_delete, sender=Order) 
def restore_stock_on_order_deletion(sender, instance, **kwargs):
    
    if instance.order_status == 'отменен':
        return

    
    for detail in instance.orderdetail_set.all():
        souvenir = detail.souvenir
        souvenir.availability = F('availability') + detail.souvenir_count
        souvenir.save(update_fields=['availability'])