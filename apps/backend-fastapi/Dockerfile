FROM python:3.12-slim

WORKDIR /app

COPY packages/database-fastapi/ /common/

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

COPY apps/backend-fastapi/requirements.txt .

RUN pip install --no-cache-dir --default-timeout=120 --retries 10 /common
RUN pip install --no-cache-dir --default-timeout=120 --retries 10 -r requirements.txt

COPY apps/backend-fastapi/app/ ./app/

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
