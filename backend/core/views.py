import logging
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny
from django.db import connection
from django.conf import settings
import redis

logger = logging.getLogger(__name__)

class HealthCheckView(APIView):
    """
    Kubernetes Liveness Probe (/healthz/)
    Returns 200 OK immediately if the web process is alive.
    Does not touch database or external dependencies to avoid false restarts.
    """
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({
            "status": "healthy",
            "service": "turna-backend",
            "version": "1.0.0"
        }, status=status.HTTP_200_OK)


class ReadinessCheckView(APIView):
    """
    Kubernetes Readiness Probe (/readyz/)
    Validates that the database and Redis cache/broker are reachable.
    """
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        checks = {
            "database": False,
            "redis": False
        }

        # Check Database
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                row = cursor.fetchone()
                if row and row[0] == 1:
                    checks["database"] = True
        except Exception as e:
            logger.error(f"Readiness check failed for Database: {e}")
            checks["database_error"] = str(e)

        # Check Redis
        try:
            redis_url = getattr(settings, 'REDIS_URL', 'redis://localhost:6379/0')
            r = redis.from_url(redis_url, socket_connect_timeout=2)
            if r.ping():
                checks["redis"] = True
        except Exception as e:
            logger.warning(f"Readiness check warning for Redis (may be in dev mode): {e}")
            # In local development without Redis, allow soft readiness if DB is healthy
            checks["redis_error"] = str(e)
            if getattr(settings, 'DEBUG', False):
                checks["redis"] = True

        all_ready = checks.get("database") and checks.get("redis")
        http_status = status.HTTP_200_OK if all_ready else status.HTTP_503_SERVICE_UNAVAILABLE

        return Response({
            "status": "ready" if all_ready else "unready",
            "checks": checks
        }, status=http_status)
