from rest_framework.views import exception_handler
from rest_framework.exceptions import APIException
from rest_framework import status

class ResourceConflictException(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = 'The requested resource is in conflict with current state.'
    default_code = 'resource_conflict'

def custom_exception_handler(exc, context):
    # Call REST framework's default exception handler first,
    # to get the standard error response.
    response = exception_handler(exc, context)

    if response is not None:
        error_code = getattr(exc, 'default_code', 'api_error')
        if hasattr(exc, 'detail') and isinstance(exc.detail, dict):
            details = exc.detail
            message = "Validation or request processing failed."
        elif hasattr(exc, 'detail') and isinstance(exc.detail, list):
            details = exc.detail
            message = str(exc.detail[0]) if exc.detail else "Error occurred."
        else:
            details = str(exc.detail) if hasattr(exc, 'detail') else str(exc)
            message = details

        response.data = {
            'success': False,
            'error': {
                'code': error_code,
                'message': message,
                'details': details,
                'status_code': response.status_code
            }
        }
    else:
        # Unhandled 500 error formatting
        response_data = {
            'success': False,
            'error': {
                'code': 'internal_server_error',
                'message': 'An unexpected server error occurred.',
                'details': str(exc),
                'status_code': 500
            }
        }
        from rest_framework.response import Response
        response = Response(response_data, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    return response
