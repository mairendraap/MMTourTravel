FROM node:22-slim

# Install Chromium and its dependencies for Puppeteer (whatsapp-web.js)
RUN apt-get update && apt-get install -y \
    chromium \
    libnss3 \
    libatk-bridge2.0-0 \
    libx11-xcb1 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxi6 \
    libxtst6 \
    libnss3 \
    libcups2 \
    libxss1 \
    libxrandr2 \
    libasound2 \
    libpango1.0-0 \
    libatk1.0-0 \
    libgtk-3-0 \
    && rm -rf /var/lib/apt/lists/*

# Environment variable to tell Puppeteer to use the installed Chromium
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium

WORKDIR /app

# Copy package files and patches, then install dependencies.
# patches/ must be present during npm install so postinstall (patch-package)
# can fix the whatsapp-web.js media-send bug that breaks invoice/tagihan WA.
COPY package*.json ./
COPY patches ./patches
RUN npm install

# Copy application source code
COPY . .

# Build Next.js with increased memory limit and standalone disabled
ENV NODE_OPTIONS="--max-old-space-size=2048"
RUN npm run build

# Hanya Next.js. Bot WhatsApp (3001) sengaja tidak dibuka ke luar container.
EXPOSE 3000

# Run both services
CMD ["npm", "run", "start:docker"]
