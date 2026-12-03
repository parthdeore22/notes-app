FROM nginx:stable-alpine

# 1. Config first: changes rarely
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 2. Site files last: they change often
COPY public/ /usr/share/nginx/html/

EXPOSE 80