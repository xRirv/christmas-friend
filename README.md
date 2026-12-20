# Christmas Friend

Secret Santa gift exchanges for classes, hostels and office teams. Join with a code,
write a wishlist, and get a fair, secret draw. Not even the organiser sees the pairs.

Built for AWS Winter Hacks by team APNBF5.

**Live site:** https://0516rqy356.execute-api.ap-south-1.amazonaws.com

## How it works

1. The organiser creates a group and shares a 6-character join code.
2. Members sign in, join with the code and write a wishlist.
3. The organiser presses Draw. A Kafka consumer assigns everyone in one random cycle, so nobody
   draws themselves. Each person can only ever see their own recipient.

## AWS architecture

    Browser -> API Gateway (HTTPS) -> EC2: nginx -> React build
                                                 -> /api -> Spring Boot -> RDS PostgreSQL
                                                                        -> Redis, Kafka (containers)

| Service | What it does here |
|---|---|
| API Gateway | Public HTTPS address, throttling, and the secret header that nginx requires |
| EC2 | Runs the Docker stack; no SSH, administered through Systems Manager |
| RDS (PostgreSQL 16) | The database; only the EC2 security group can reach it |
| Cognito | Sign-up, login and the tokens that the backend verifies |
| CloudWatch Logs | Logs from every container, in the `/christmas-friend` log group |
| Systems Manager | Deployments, and encrypted storage for passwords (Parameter Store) |

To deploy the latest `main`, run `infra/aws/publish.sh` in AWS CloudShell.

## Run locally

Needs Java 21, Node 22+ and Docker. One command starts everything:

    ./infra/dev.sh              # or: ./infra/dev.sh --cognito, with your pool in .env.cognito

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
