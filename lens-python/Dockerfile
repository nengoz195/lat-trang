FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY server.py .
ENV LENS_HOST=0.0.0.0 PORT=8765 PYTHONUNBUFFERED=1
USER 10001
CMD ["python","server.py"]
