# Turna — Your Time. Your Turn.
### Enterprise Healthcare Appointment Booking & Real-Time Slot Management Platform
*Deployed on Red Hat OpenShift with Full Production-Grade DevOps, HPA, PDB, and Zero-Downtime Rolling Updates.*

---

## 🌟 Overview

**Turna** is an enterprise-grade full-stack healthcare appointment scheduling platform engineered to eliminate physical hospital queues and eliminate booking clashes. Featuring row-level InnoDB database locking (`select_for_update()`), 30-day automated slot generation via Celery Beat, asynchronous 30-minute reminder dispatch, and a modern Vite + Tailwind CSS React frontend.

---

## 🏗 System Architecture

```
+----------------------------------------------------------------------------------------------------+
|                                    OpenShift Route (TLS Edge)                                      |
+----------------------------------------------------------------------------------------------------+
                                      |                                  |
                                      v (/api, /healthz, /readyz)        v (/*)
                        +---------------------------+       +---------------------------+
                        |      Backend Service      |       |     Frontend Service      |
                        |     (Round-Robin LB)      |       |         (Nginx)           |
                        +---------------------------+       +---------------------------+
                                      |                                  |
                   +------------------+------------------+               |
                   |                  |                  |               |
                   v                  v                  v               v
             Backend Pod 1      Backend Pod 2      Backend Pod N    Frontend Pods (2x)
             (Django/Gunicorn)  (Django/Gunicorn)   (HPA: 2-6)
                   |
     +-------------+-------------+
     |                           |
     v                           v
+------------------+    +------------------+    +-------------------+    +-------------------+
|  MySQL InnoDB    |    |  Redis Broker    |    |   Celery Worker   |    |   Celery Beat     |
| (StatefulSet+PVC)|    | (Cache/Queue)    |    | (Async Reminders) |    | (Slot Generation) |
+------------------+    +------------------+    +-------------------+    +-------------------+
                                                          |
                                                          v
                                                +-------------------+
                                                | Knative Function  |
                                                | (CloudEvents)     |
                                                +-------------------+
```

---

## 🚀 Tech Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router 6, Axios | Responsive, mobile-first design, interactive 30-day calendar carousel, real-time slot pills. |
| **Backend** | Django 5.1, Django REST Framework (DRF), SimpleJWT | RESTful API, rate-limiting, drf-spectacular OpenAPI/Swagger. |
| **Database** | MySQL 8.0 with InnoDB Storage Engine | Row-level locking with `select_for_update()` inside atomic transactions. |
| **Background Jobs** | Celery 5.6 + Redis 7 | 30-day periodic slot generation & scheduled 30-min reminders. |
| **Serverless** | Knative Serving & Eventing | CloudEvent-driven reminder execution with scale-to-zero. |
| **Containerization** | Docker Multi-Stage (python:3.12-slim, nginx-unprivileged) | Non-root UID 1001 OpenShift compliant. |
| **Orchestration** | Red Hat OpenShift 4.x / Kubernetes | Deployments, Services, Routes, HPA, PDB, NetworkPolicies, RBAC. |
| **CI/CD** | GitHub Actions | Automated Linting, Pytest Concurrency Tests, Container Build & Quay.io Push, OpenShift Deploy. |

---

## 📂 Project Structure

```
Turna/
├── backend/
│   ├── turna/                  # Django project settings, Celery app & WSGI/ASGI
│   ├── core/                   # Shared exceptions, notifications service, /healthz & /readyz probes
│   ├── accounts/               # Custom User model (Patient, Doctor, Admin), JWT auth views
│   ├── hospitals/              # Hospital & Department models, seed_turna_data command
│   ├── doctors/                # Doctor, DoctorSchedule, Slot models, 30-day slot generator
│   ├── bookings/               # Booking & Notification models, select_for_update locking, Celery tasks
│   ├── tests/                  # Pytest test suite & concurrency clash prevention tests
│   ├── manage.py
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── conftest.py
│   ├── .env.example
│   └── Dockerfile              # Multi-stage Python 3.12 runner (UID 1001)
├── frontend/
│   ├── src/
│   │   ├── components/         # Navbar, Footer, ProtectedRoute, Toast
│   │   ├── context/            # AuthContext with JWT refresh
│   │   ├── pages/              # HospitalSearch, Detail, Doctors, Slots, Booking, Success, MyBookings
│   │   ├── services/           # Axios API service
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── nginx.conf
│   └── Dockerfile              # Multi-stage Vite build -> Nginx unprivileged (port 8080)
├── k8s/
│   ├── backend-deployment.yaml # RollingUpdate, securityContext, probes, resources
│   ├── backend-service.yaml    # Round-Robin ClusterIP service
│   ├── backend-hpa.yaml        # Scale 2-6 pods at 70% CPU
│   ├── backend-pdb.yaml        # PodDisruptionBudget (minAvailable: 1)
│   ├── frontend-deployment.yaml# Nginx UI deployment (2 replicas)
│   ├── frontend-service.yaml
│   ├── route.yaml              # OpenShift Route with TLS edge termination
│   ├── configmap.yaml          # Environment configuration
│   ├── secret.example.yaml     # Credentials template
│   ├── mysql-statefulset.yaml  # MySQL 8.0 InnoDB StatefulSet
│   ├── mysql-pvc.yaml          # Persistent volume claim (5Gi)
│   ├── celery-worker-deployment.yaml
│   ├── celery-beat-deployment.yaml
│   ├── networkpolicy.yaml      # Zero-trust default-deny + allow rules
│   ├── rbac.yaml               # ServiceAccount, Role & RoleBinding
│   ├── knative-reminder-service.yaml # Serverless CloudEvent reminder trigger
│   └── service-monitor.yaml    # Prometheus ServiceMonitor & Grafana Dashboard
├── serverless/
│   └── reminder-function/      # Knative function code, handler & Dockerfile
├── .github/workflows/
│   └── ci-cd.yaml              # GitHub Actions full CI/CD pipeline
├── docker-compose.yml          # Full-stack local orchestration
├── DEMO.md                     # Live OpenShift demo & load testing runbook
└── README.md
```

---

## ⚡ Quickstart: Local Development

### Prerequisites
- Python 3.12+
- Node.js 20+ & npm
- Docker & Docker Compose (optional)

### Option A: Local Run with Virtual Environment & Vite

#### 1. Backend Setup:
```bash
cd backend
python -m venv venv

# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py seed_turna_data
python manage.py runserver 0.0.0.0:8000
```

#### 2. Frontend Setup:
```bash
cd ../frontend
npm install
npm run dev
```

Visit `http://localhost:5173` to explore the application!

---

### Option B: Full-Stack Docker Compose
Run the entire platform (Backend + Frontend + MySQL 8.0 + Redis 7 + Celery Worker + Celery Beat) with a single command:

```bash
docker compose up --build
```
- Frontend UI: `http://localhost:8080`
- Backend API: `http://localhost:8000/api/`
- Swagger Docs: `http://localhost:8000/api/docs/`

---

## 🧪 Automated Testing & Concurrency Clash Verification

Run the full pytest suite:

```bash
cd backend
pytest -v
```

### Clash Prevention Test (`tests/test_concurrency.py`)
Simulates two simultaneous HTTP requests trying to book the exact same slot in parallel threads:
- **Thread 1**: Acquires `select_for_update()` row lock -> Slot marked `booked` -> Returns `201 Created`.
- **Thread 2**: Sees slot is no longer `available` -> Transaction rolls back -> Returns `409 Conflict`.
- **Result**: Proves zero double-booking is mathematically possible.

---

## 🚢 Red Hat OpenShift Production Deployment

### 1. Create Namespace & Secrets
```bash
oc new-project turna
oc create secret generic turna-secret \
  --from-literal=SECRET_KEY="production-secret-key-replace-me" \
  --from-literal=MYSQL_ROOT_PASSWORD="root_secure_pass" \
  --from-literal=MYSQL_DATABASE="turna_db" \
  --from-literal=MYSQL_USER="turna_user" \
  --from-literal=MYSQL_PASSWORD="turna_secure_pass" \
  --from-literal=RAZORPAY_KEY_ID="rzp_test_turna_mock_key" \
  --from-literal=RAZORPAY_KEY_SECRET="rzp_test_turna_mock_secret"
```

### 2. Apply Kubernetes / OpenShift Manifests
```bash
oc apply -f k8s/rbac.yaml
oc apply -f k8s/configmap.yaml
oc apply -f k8s/networkpolicy.yaml
oc apply -f k8s/mysql-pvc.yaml
oc apply -f k8s/mysql-statefulset.yaml
oc apply -f k8s/backend-deployment.yaml
oc apply -f k8s/backend-service.yaml
oc apply -f k8s/backend-hpa.yaml
oc apply -f k8s/backend-pdb.yaml
oc apply -f k8s/frontend-deployment.yaml
oc apply -f k8s/frontend-service.yaml
oc apply -f k8s/celery-worker-deployment.yaml
oc apply -f k8s/celery-beat-deployment.yaml
oc apply -f k8s/route.yaml
```

### 3. Verify Rollout & Access
```bash
oc get routes -n turna
oc get pods -n turna
```

---

## 🔑 Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Demo Patient** | `demo.patient@turna.health` | `patient123` |
| **SuperAdmin** | `admin@turna.health` | `Admin@Turna2026` |

---

## 📖 API Documentation

Interactive Swagger 3.0 UI is available at `/api/docs/`:
- `POST /api/auth/register/` — Patient registration
- `POST /api/auth/login/` — JWT authentication
- `GET /api/hospitals/?search=&city=` — Search medical facilities
- `GET /api/hospitals/{hospital_id}/departments/` — List clinical departments
- `GET /api/departments/{department_id}/doctors/` — List specialist doctors
- `GET /api/doctors/{doctor_id}/slots/?date=YYYY-MM-DD` — Real-time availability
- `POST /api/bookings/` — Atomic booking with `select_for_update()` lock
- `DELETE /api/bookings/{booking_id}/` — Cancel booking & revert slot
- `GET /api/users/me/bookings/` — My appointments list
- `GET /healthz/` — Kubernetes Liveness Probe
- `GET /readyz/` — Kubernetes Readiness Probe
