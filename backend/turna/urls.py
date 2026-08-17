from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView
from core.views import HealthCheckView, ReadinessCheckView

urlpatterns = [
    # Admin Panel
    path('admin/', admin.site.urls),

    # Health & Readiness Probes (for Kubernetes / OpenShift)
    path('healthz/', HealthCheckView.as_view(), name='liveness-probe'),
    path('readyz/', ReadinessCheckView.as_view(), name='readiness-probe'),

    # Prometheus Metrics
    path('', include('django_prometheus.urls')),

    # API Documentation (drf-spectacular)
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    # Application APIs
    path('api/auth/', include('accounts.urls')),
    path('api/', include('hospitals.urls')),
    path('api/', include('doctors.urls')),
    path('api/', include('bookings.urls')),
]
