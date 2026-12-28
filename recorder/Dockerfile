# The OBRIUM recorder on its own (D-169). Build from the project folder:  docker build -f recorder/Dockerfile -t obrium-recorder .
FROM python:3.11-slim
WORKDIR /app
RUN pip install --no-cache-dir websockets==17.4
COPY src/tradinglab/__init__.py tradinglab/
COPY src/tradinglab/recorder tradinglab/recorder
ENV PYTHONPATH=/app RECORDER_DIR=/data RECORDER_HOST=0.0.0.0
VOLUME /data
EXPOSE 8787
CMD ["python", "-m", "tradinglab.recorder"]
