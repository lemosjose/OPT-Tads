FROM node:latest

WORKDIR /app

RUN groupadd -r appuser && useradd -r -g appuser appuser

COPY package.json ./

RUN npm install -g pnpm && pnpm install

COPY . .

RUN chown -R appuser:appuser /app

USER appuser

EXPOSE 3000

CMD ["pnpm", "start"]

