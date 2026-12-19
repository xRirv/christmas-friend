# Christmas Friend

Secret Santa gift exchanges for classes, hostels and office teams. Join with a code,
write a wishlist, and get a fair, secret draw. Not even the organiser sees the pairs.

Built for AWS Winter Hacks by team APNBF5.

## Run locally

Needs Java 21 and Docker. Start Postgres, Redis and Kafka:

    docker compose -f infra/docker-compose.dev.yml up -d --wait

Run the backend on http://localhost:8080 (use your own Cognito values to sign in):

    cd backend
    export DB_URL=jdbc:postgresql://localhost:5432/app DB_USER=app DB_PASS=change-me
    export REDIS_HOST=localhost REDIS_PASSWORD=change-me KAFKA_BOOTSTRAP=localhost:29092
    export COGNITO_ISSUER=https://cognito-idp.ap-south-1.amazonaws.com/ap-south-1_XXXXXXX
    export COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxx
    ./mvnw spring-boot:run

## Tests

    cd backend
    ./mvnw test                   # fast, no Docker
    ./mvnw verify -Pintegration   # also the full flow on Testcontainers

Coverage report: `backend/target/site/jacoco/index.html`.

## Future work

- Transactional outbox for Kafka events. Today an event lost between the database commit and
  Kafka is recovered by failing the draw after two minutes, so the organiser can retry.

## AI tools used

- Claude Code
