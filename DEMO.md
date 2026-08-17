# Turna — Live Demonstration & Verification Runbook
**"Your Time. Your Turn" — Enterprise Healthcare Appointment Platform on Red Hat OpenShift**

This document provides the step-by-step procedure to demonstrate the full functionality, resiliency, auto-scaling, zero-downtime rolling updates, and monitoring of Turna deployed on Red Hat OpenShift.

---

## 1. Accessing Application via OpenShift Route

### 1.1 Discover OpenShift Route URLs
Run the following command to retrieve the public TLS edge-terminated hostnames:

```bash
# Get all Routes in the turna namespace
oc get routes -n turna
```

**Expected Output:**
```
NAME               HOST/PORT                                           PATH   SERVICES           PORT   TERMINATION   WILDCARD
turna-web-route    turna-web-turna.apps.sandbox.openshift.com                 frontend-service   http   edge          None
turna-api-route    turna-api-turna.apps.sandbox.openshift.com          /api   backend-service    http   edge          None
```

### 1.2 Open Applications in Browser
- **Frontend SPA**: `https://turna-web-turna.apps.sandbox.openshift.com/`
- **Swagger / OpenAPI Documentation**: `https://turna-web-turna.apps.sandbox.openshift.com/api/docs/`
- **Django Admin Portal**: `https://turna-web-turna.apps.sandbox.openshift.com/admin/`
  - Username: `admin@turna.health`
  - Password: `Admin@Turna2026`

---

## 2. Interactive End-to-End User Flow Demonstration

1. **Patient Login**:
   - Navigate to `/login` and click **"Demo Patient"** (loads `demo.patient@turna.health` / `patient123`).
2. **Hospital Discovery**:
   - Filter by City (e.g. `Bengaluru`, `Delhi`, `Mumbai`) or search for `"Apollo"`.
   - Click on **"Apollo Multi-Specialty Hospital"**.
3. **Department & Doctor Selection**:
   - Select **"Cardiology"** department.
   - Choose **Dr. Rajesh K. Varma** (Interventional Cardiologist) and click **"View Available Slots"**.
4. **Interactive 30-Day Slot Selection**:
   - Pick an appointment date (e.g. tomorrow or upcoming date).
   - Select an **Available** time slot (e.g. `10:00 AM - 10:30 AM`).
5. **Guaranteed Booking & Payment Confirmation**:
   - Click **"Confirm & Pay"** to enter the checkout overview.
   - Confirm with Razorpay Sandbox Test Checkout.
   - **Result**: Immediate transition to `/bookings/success` displaying:
     - Allotted Appointment Time window.
     - Confirmation of the scheduled **30-minute automated reminder**.
6. **Appointment Management & Instant Slot Release**:
   - Navigate to `/my-bookings` to view the upcoming appointment.
   - Click **"Cancel Turn"** -> Slot is instantly released back to `available` state in the database and the pending reminder Celery task is revoked.

---

## 3. Demonstrating Clash Prevention (Atomic Row-Level Locking)

Run the automated concurrency verification test to prove clash prevention under parallel load:

```bash
# Execute concurrency test simulating simultaneous booking requests for the same slot
pytest backend/tests/test_concurrency.py -v
```

**Verification Proof:**
- 2 parallel requests hit `POST /api/bookings/` for the exact same slot ID.
- First transaction acquires the `select_for_update()` row lock, marks slot `booked`, and returns `201 Created`.
- Second transaction detects slot status is no longer `available`, aborts with rollback, and returns `409 Conflict`.

---

## 4. Demonstrating Horizontal Pod Autoscaling (HPA) Under Load

### 4.1 Observe Current Backend Pod Replicas
```bash
oc get hpa turna-backend-hpa -n turna --watch
```

Initial status:
```
NAME                REFERENCE                  TARGETS         MINPODS   MAXPODS   REPLICAS   AGE
turna-backend-hpa   Deployment/turna-backend   cpu: 4%/70%     2         6         2          10m
```

### 4.2 Generate High-Concurrency Traffic Load
Use `hey` or Apache Benchmark (`ab`) to simulate 10,000 requests with 50 concurrent workers hitting the health/discovery endpoint:

```bash
# Using hey load testing tool
hey -n 10000 -c 50 -m GET https://turna-web-turna.apps.sandbox.openshift.com/api/hospitals/

# OR using Apache Benchmark (ab)
ab -n 10000 -c 50 https://turna-web-turna.apps.sandbox.openshift.com/api/hospitals/
```

### 4.3 Observe Auto-Scaling Behavior
Within 15-30 seconds, CPU utilization surpasses 70%, and HPA scales backend pods from **2 -> 4 -> 6 replicas**:

```
NAME                REFERENCE                  TARGETS          MINPODS   MAXPODS   REPLICAS   AGE
turna-backend-hpa   Deployment/turna-backend   cpu: 112%/70%    2         6         4          11m
turna-backend-hpa   Deployment/turna-backend   cpu: 84%/70%     2         6         6          12m
```

Verify newly spawned pods:
```bash
oc get pods -l app=turna-backend -n turna
```

---

## 5. Demonstrating Zero-Downtime Rolling Update

### 5.1 Trigger a Rolling Update
Update the container image tag or environment variable on the deployment:

```bash
# Trigger rollout update
oc patch deployment/turna-backend -p '{"spec":{"template":{"metadata":{"annotations":{"update":"v1.0.1"}}}}}' -n turna
```

### 5.2 Monitor Zero-Downtime Transition
Run a continuous availability loop while watching the rollout:

```bash
# In terminal 1: Watch rollout status
oc rollout status deployment/turna-backend -n turna

# In terminal 2: Verify zero dropped requests during rollout
while true; do curl -s -o /dev/null -w "%{http_code}\n" https://turna-web-turna.apps.sandbox.openshift.com/healthz/; sleep 0.2; done
```

**Observation:**
- `maxSurge: 1` brings up the new pod first.
- `startupProbe` and `readinessProbe` ensure the new pod is fully warm before receiving traffic.
- `maxUnavailable: 0` ensures old pods are only terminated after new pods are `Ready`.
- Every HTTP response in Terminal 2 remains `200 OK` throughout the update.

---

## 6. Viewing Logs & Prometheus Metrics in OpenShift Console

### 6.1 OpenShift Developer Perspective -> Observe
1. Log in to the OpenShift Web Console.
2. Switch to the **Developer Perspective** and select project **`turna`**.
3. Click on **Observe** in the left navigation sidebar:
   - **Metrics Tab**: View real-time CPU, Memory, Network Bandwidth, and Request Latency graphs.
   - **Logs Tab**: View aggregated, filtered JSON structured logs from `turna-backend`, `turna-frontend`, `turna-celery-worker`, and `turna-mysql`.
   - **Alerts Tab**: View active cluster and application alerts.

### 6.2 Stream Logs via CLI
```bash
# Follow backend API logs
oc logs -f deployment/turna-backend -c backend -n turna

# Follow Celery Worker reminder task logs
oc logs -f deployment/turna-celery-worker -c celery-worker -n turna
```

---

## 7. Demonstrating Knative Serverless Reminder Function

Trigger a CloudEvent reminder via curl:

```bash
curl -X POST http://turna-reminder-function.turna.svc.cluster.local \
  -H "Content-Type: application/json" \
  -H "Ce-Type: turna.reminder.dispatch" \
  -H "Ce-Source: turna.demo" \
  -d '{
    "booking_id": 101,
    "email": "demo.patient@turna.health",
    "doctor_name": "Dr. Rajesh K. Varma",
    "appointment_time": "10:00 AM - 10:30 AM"
  }'
```

**Result:**
The Knative function scales from 0 to 1 pod on-demand, logs the reminder delivery event, and scales back down to 0 after inactivity.
