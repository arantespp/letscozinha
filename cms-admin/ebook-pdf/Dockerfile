# Gerador do PDF dos e-books, para uma função do naturali (AWS Lambda, arm64).
# Só o último estágio é arm64, e ele não roda nada: dispensa emulação no build.
FROM --platform=$BUILDPLATFORM public.ecr.aws/docker/library/node:24-slim AS code
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run typecheck && npm run build

FROM --platform=$BUILDPLATFORM public.ecr.aws/docker/library/node:24-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --os=linux --cpu=arm64 --libc=glibc

FROM public.ecr.aws/lambda/nodejs:24-arm64
COPY package.json ${LAMBDA_TASK_ROOT}/
COPY --from=dependencies /app/node_modules ${LAMBDA_TASK_ROOT}/node_modules
COPY assets ${LAMBDA_TASK_ROOT}/assets
COPY --from=code /app/dist/index.js ${LAMBDA_TASK_ROOT}/
CMD ["index.handler"]
