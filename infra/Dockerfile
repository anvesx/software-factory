# One image for both programs. Build from the repo root:
#   docker build -f infra/Dockerfile -t <image> .
FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates \
  && rm -rf /var/lib/apt/lists/* && npm install -g pnpm@8.15.0
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile
COPY . .
USER node
# There is no cloud start file yet. Fail with a reason instead of starting the local, test-login setup.
CMD ["node", "-e", "throw new Error('No cloud start file yet: see infra/README.md')"]
