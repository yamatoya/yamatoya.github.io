FROM node:24-alpine
WORKDIR /app
COPY api/model.mjs api/server.mjs api/openapi.json ./api/
COPY api/v1/corpus.json ./api/v1/corpus.json
USER node
ENV HOST=0.0.0.0 PORT=8787
EXPOSE 8787
CMD ["node", "api/server.mjs"]
