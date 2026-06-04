# ─────────────────────────────────────────────────────────────────────────────
# Stage 1 : Build Angular
# ─────────────────────────────────────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

# Copier les manifestes en premier pour profiter du cache Docker sur npm install
COPY package.json package-lock.json ./

# Installation des dépendances (ci = reproductible, sans màj du lock)
# --legacy-peer-deps : nécessaire pour résoudre les conflits de peer deps Angular
RUN npm ci --prefer-offline --legacy-peer-deps

# Copier le reste du code source
COPY . .

# Build de production
RUN npm run build -- --configuration production

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2 : Servir avec nginx
# ─────────────────────────────────────────────────────────────────────────────
FROM nginx:1.27-alpine AS runtime

# Supprimer la config nginx par défaut
RUN rm /etc/nginx/conf.d/default.conf

# Copier notre config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copier les fichiers buildés depuis le stage builder
# @angular/build:application produit les fichiers dans dist/<project>/browser/
COPY --from=builder /app/dist/front-bo-credit/browser /usr/share/nginx/html

# Utiliser un utilisateur non-root pour la sécurité
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html

EXPOSE 80

# Healthcheck
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost/index.html || exit 1

CMD ["nginx", "-g", "daemon off;"]
