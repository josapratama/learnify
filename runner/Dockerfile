FROM node:22-alpine

WORKDIR /runner
RUN apk add --no-cache python3 g++ go rust && adduser -D -u 10001 runner

COPY server.mjs ./server.mjs

ENV PORT=4000
ENV GOCACHE=/tmp/go-cache
ENV GOPATH=/tmp/go

USER runner
EXPOSE 4000

CMD ["node", "server.mjs"]
