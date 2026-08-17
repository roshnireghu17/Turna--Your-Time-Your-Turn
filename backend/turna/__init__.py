from .celery import app as celery_app

# PyMySQL integration for MySQL database connectivity
try:
    import pymysql
    pymysql.install_as_MySQLdb()
except ImportError:
    pass

__all__ = ('celery_app',)
