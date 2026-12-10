FROM python:3.12-slim

WORKDIR /app

COPY apps/backend-correlation/app/ ./app/

COPY packages/database-fastapi/ /common/

RUN pip install --no-cache-dir --default-timeout=120 --retries 10 /common

CMD ["sh", "-c", "python -c 'from common.db import create_db; create_db()'; python -u app/wazuh_midlware.py archives & python -u app/wazuh_midlware.py alerts & wait"]