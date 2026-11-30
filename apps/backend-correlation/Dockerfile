FROM python:3.12-slim

WORKDIR /app

COPY backend-correlation/requirements.txt .

COPY backend-correlation/app/ ./app/

COPY common/ /common/

RUN pip install --no-cache-dir --default-timeout=120 --retries 10 -r requirements.txt

RUN pip install --no-cache-dir --default-timeout=120 --retries 10 /common

EXPOSE 8001

# CMD ["sh", "-c", "python -u app/wazuh_midlware.py archives & python -u app/wazuh_midlware.py alerts & wait"]
CMD ["sh", "-c", "python -c 'from common.db import create_db; create_db()'; python -u app/wazuh_midlware.py archives & python -u app/wazuh_midlware.py alerts & wait"]