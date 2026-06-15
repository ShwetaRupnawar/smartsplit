import logging
from .models import Activity

logger = logging.getLogger(__name__)

def log_activity(group, user, activity_type, message, expense=None):
    """
    Helper function to log a group activity (e.g. expense, comment, settlement).
    """
    try:
        Activity.objects.create(
            group=group,
            user=user,
            activity_type=activity_type,
            message=message,
            expense=expense,
        )
    except Exception as e:
        logger.error(f"Failed to log activity: {e}")
