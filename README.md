# Christmas Friend

Secret Santa gift exchanges for classes, hostels and office teams. Join with a code,
write a wishlist, and get a fair, secret draw. Not even the organiser sees the pairs.

Built for AWS Winter Hacks by team APNBF5.

## Run locally

Needs Java 21, Node 22+ and Docker. One command starts everything:

    ./infra/dev.sh

Then open http://localhost:5173. Locally, a small dev login (`infra/dev-login`) stands in for
Amazon Cognito: type any name to become that user. To try a whole group on one computer, use a
different browser profile or private window for each person. The dev login has no passwords and
listens on 127.0.0.1 only. It is never part of the production stack.

## Production-like stack

Nginx serves the React build and proxies `/api` to Spring Boot. Only nginx publishes a port.

    cp .env.example .env      # then fill in real values
    docker compose --env-file .env -f infra/docker-compose.yml up -d --build --wait

Add `--profile local-db` to run Postgres in a container instead of using Amazon RDS. With
`ORIGIN_CHECK=on`, nginx rejects requests that lack the `X-Origin-Verify` header, which
API Gateway adds. The `VITE_*` values are built into the page, so rebuild after changing them.

## Tests

    cd backend
    ./mvnw test                   # fast, no Docker
    ./mvnw verify -Pintegration   # also the full flow on Testcontainers

    cd frontend
    npm test -- --run
    npm run lint

Backend coverage report: `backend/target/site/jacoco/index.html`.

## Future work

- Transactional outbox for Kafka events. Today an event lost between the database commit and
  Kafka is recovered by failing the draw after two minutes, so the organiser can retry.

## AI tools used

- Claude Code
