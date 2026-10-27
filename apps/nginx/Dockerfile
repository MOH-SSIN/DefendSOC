FROM nginx:alpine

# Install openssl and generate self-signed SSL certificate for HTTPS (42 Mandatory Rule)
RUN apk add --no-cache openssl && \
    mkdir -p /etc/nginx/ssl && \
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout /etc/nginx/ssl/defendsoc.key \
    -out /etc/nginx/ssl/defendsoc.crt \
    -subj "/C=MA/ST=BeniMellal/L=Khouribga/O=1337/OU=DefendSOC/CN=localhost"

COPY apps/nginx/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80 443

CMD ["nginx", "-g", "daemon off;"]