FROM python:3.12-slim

WORKDIR /app

COPY common/ /common/

# Prevent Python from writing pyc files and buffering stdout
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

COPY backend-fastapi/requirements.txt .

RUN pip install --no-cache-dir --default-timeout=120 --retries 10 /common
RUN pip install --no-cache-dir --default-timeout=120 --retries 10 -r requirements.txt

COPY backend-fastapi/app/ ./app/

EXPOSE 8000

# Run FastAPI with Uvicorn worker
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
