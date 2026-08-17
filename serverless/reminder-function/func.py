import os
import json
import logging
from flask import Flask, request, jsonify
from datetime import datetime, timedelta

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("turna-knative-function")

app = Flask(__name__)

@app.route('/', methods=['POST', 'GET'])
def handle_cloudevent():
    """
    CloudEvent Handler for Turna Appointment Reminders.
    Handles Knative PingSource events and direct CloudEvent webhooks.
    """
    if request.method == 'GET':
        return jsonify({"status": "healthy", "service": "turna-reminder-serverless"}), 200

    try:
        event_data = request.get_json(silent=True) or {}
        headers = dict(request.headers)
        
        ce_type = headers.get('Ce-Type', 'turna.reminder.check')
        ce_source = headers.get('Ce-Source', 'turna.knative')

        logger.info(f"Received CloudEvent: Type={ce_type}, Source={ce_source}, Data={event_data}")

        # Process reminder logic
        booking_id = event_data.get('booking_id')
        user_email = event_data.get('email', 'turnayourtimeyourturn@gmail.com')
        doctor_name = event_data.get('doctor_name', 'Doctor')
        appointment_time = event_data.get('appointment_time', str(datetime.now()))

        logger.info(
            f" [REMINDER DISPATCHED] To: {user_email} | "
            f"Doctor: {doctor_name} | Allotted Time: {appointment_time} | Booking Ref: #{booking_id}"
        )

        return jsonify({
            "status": "success",
            "message": f"Appointment reminder CloudEvent processed successfully for {user_email}",
            "timestamp": datetime.utcnow().isoformat()
        }), 200

    except Exception as e:
        logger.error(f"Error handling CloudEvent: {e}")
        return jsonify({"status": "error", "error": str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8080))
    app.run(host='0.0.0.0', port=port)
