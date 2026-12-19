FROM python:3.12-alpine
WORKDIR /shop
COPY shop.py index.html app.js style.css ./
USER 10001
CMD ["python","-B","shop.py"]
