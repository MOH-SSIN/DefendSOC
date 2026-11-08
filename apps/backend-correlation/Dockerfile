FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir --default-timeout=120 --retries 10 -r requirements.txt

COPY app/ ./app/

EXPOSE 8001

# Runs as root so it can read Wazuh's log files (owned by the wazuh user, mode 640).
CMD ["sh", "-c", "PYTHONPATH=app python -c 'from db import create_db; create_db()'; python -u app/wazuh_midlware.py archives & python -u app/wazuh_midlware.py alerts & uvicorn wazuh_midlware:app --app-dir app --host 0.0.0.0 --port 8001 & wait"]