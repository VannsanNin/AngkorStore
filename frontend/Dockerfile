FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./

# Tailwind CSS uses lightningcss, whose native binary is an optional
# dependency. npm treats optional downloads as best-effort, so verify the
# binding before the image is used; otherwise the dev server fails at runtime.
RUN npm ci --include=optional \
    && (node -e "require('lightningcss')" \
        || (npm ci --include=optional && node -e "require('lightningcss')"))

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]
