# CLAUDE.md — AWS Winter Hacks project (team APNBF5)

You are helping a 3-person student team finish a hackathon project in ~24 hours.
Read this whole file before every task. Follow it strictly. When this file and a
prompt disagree, ask.

---

## 0. Hard constraints (from the hackathon rules — breaking these = disqualification)

- Deadline: **Sunday 20 Dec 2026, midnight IST**. Working beats polished. Never leave `main` broken.
- Everything in this repo must be **written during the event** (after 17 Dec 2026, 8 AM IST).
  Do not paste in old projects. Libraries, starters and templates are fine.
- **Commit small and often** (after every green step) and push. The git history must show
  steady work during the event dates.
- **AWS must be used and visible** in the demo video (API Gateway, EC2, RDS, Cognito, CloudWatch).
- AI tools used (Claude Code, IntelliJ AI, etc.) must be **listed in the README**.
- Any third-party code copied in needs credit and a compatible licence.

---

## 1. The project idea  ← TEAM FILLS THIS IN

```
Name:            Christmas Friend
One-liner:       Runs the "Christmas Friend" (Secret Santa) gift exchange for college
                 classes, hostels and office teams. Join with a code, write a wishlist, and
                 get a fair, secret draw, with no WhatsApp chaos and no organiser who knows
                 every pair.
Target user:     Class reps, hostel wardens, team leads organising a December gift exchange,
                 and the 10–60 people taking part.
Core user flow:  1. Organiser creates a group (name, gift budget in ₹, exchange date) and
                    shares the 6-character join code.
                 2. Members log in, join with the code, and write their wishlist.
                 3. Organiser presses "Draw". A background job assigns everyone a secret
                    Christmas Friend. Each member sees ONLY who they're gifting and that
                    person's wishlist. Even the organiser can't see other pairs.
Main entities:   ExchangeGroup, Member, Exclusion (optional: "don't pair A with B"),
                 Assignment
Async job (Kafka):  DRAW_REQUESTED event → consumer runs the draw (random single-cycle
                 derangement, respects exclusions), saves Assignments, sets group status
                 DRAWN (or FAILED with a reason) → publishes DRAW_COMPLETED. UI polls status.
Cached reads (Redis): GET group details + member list, GET my assignment
                 (recipient + their wishlist). These get hit hard on reveal day.
```

### Domain rules
- `ExchangeGroup`: id, name (3–60 chars), joinCode (6 chars, unique, uppercase
  letters/digits without 0/O/1/I), budgetInr (100–10000), exchangeDate (today or later),
  status `OPEN | DRAWING | DRAWN | FAILED`, ownerSub, createdAt.
- `Member`: id, groupId, userSub, displayName (2–40), wishlist (≤ 500 chars), joinedAt.
  Unique (groupId, userSub). The organiser automatically joins as a member when creating the group.
- `Exclusion`: groupId, memberAId, memberBId (symmetric). Nice-to-have. Build it last.
- `Assignment`: groupId, giverMemberId, receiverMemberId. Unique per giver and per receiver.
- Joining is only allowed while status is `OPEN`. A draw needs **≥ 3 members** and status
  `OPEN` or `FAILED`. Only the owner can draw, remove members, or add exclusions.
- Draw algorithm: shuffle the members, then each one gifts the next (last → first). That gives
  one cycle and nobody draws themselves. With exclusions, retry up to 1000 shuffles. If none
  works → `FAILED` with "Too many exclusions". Use `SecureRandom`.
- Status changes `OPEN → DRAWING` in the request (409 if it isn't OPEN/FAILED), then
  `DRAWING → DRAWN/FAILED` in the consumer.
- Wishlists stay editable after the draw (evict the cached assignment of the person
  gifting this member).
- **Privacy:** no endpoint ever returns another member's assignment. Calls to
  `/assignment` return only the caller's own. Non-members get 404 on everything in a group.

### API contract (frontend and backend agree on this)
```
POST   /api/v1/groups                          {name, budgetInr, exchangeDate, displayName} → 201 GroupDto
GET    /api/v1/groups                          my groups (owned + joined), paged
GET    /api/v1/groups/{id}                     GroupDto {id,name,joinCode*,budgetInr,exchangeDate,status,isOwner,memberCount,members[{id,displayName,isOrganiser}]}
                                               (isOwner = the caller is an organiser)
                                               (*joinCode only shown to the owner)
POST   /api/v1/groups/join                     {joinCode, displayName} → 200 GroupDto (409 if already a member or not OPEN)
PUT    /api/v1/groups/{id}/me/wishlist         {wishlist} → 200
GET    /api/v1/groups/{id}/me                  my Member (displayName, wishlist)
POST   /api/v1/groups/{id}/draw                owner only → 202 {status:"DRAWING"}
GET    /api/v1/groups/{id}/status              {status, failureReason?}   (polled every 2 s while DRAWING)
GET    /api/v1/groups/{id}/assignment          {receiverDisplayName, receiverWishlist, budgetInr, exchangeDate} (404 until DRAWN)
DELETE /api/v1/groups/{id}/members/{memberId}  owner only, OPEN only → 204
PUT    /api/v1/groups/{id}/members/{memberId}/organiser   organisers only → 204 (a group can have several)
DELETE /api/v1/groups/{id}/members/{memberId}/organiser   organisers only, not yourself or the creator → 204
DELETE /api/v1/groups/{id}/me                  leave, OPEN only → 204 (409 if you are the only organiser; the last person deletes the group)
POST   /api/v1/groups/{id}/exclusions          owner only {memberAId, memberBId} → 201   (nice-to-have)
```

### Screens
1. Landing: one-line pitch + "Sign in".
2. My groups: list with status badges, plus "Create group" and "Join with code" buttons.
3. Create group form → success view with a big join code and a "copy invite message" button.
4. Group page: details, member list, my wishlist editor. Owner sees the Draw button (disabled
   below 3 members). While DRAWING it shows a spinner.
5. Reveal card (after DRAWN): "You're gifting **X**" + wishlist + budget + date.

### Rate limits (Redis)
- `POST /groups/join`: 10/min per user (stops people brute-forcing join codes).
- `POST /groups/{id}/draw`: 3/min per user.
- Everything else under `/api`: 120/min per user.

**Claude: if anything above conflicts with a request, ask before writing domain code.**

Scope rule: build the **one core flow end-to-end first** (UI → API → DB → back to UI),
deployed. Only then add extras.

---

## 2. Tech stack (do not change without asking)

| Layer | Choice |
|---|---|
| Backend | Java 21, latest stable Spring Boot (from start.spring.io), Maven wrapper (`./mvnw`) |
| Backend libs | Web, Validation, Data JPA, Security + OAuth2 Resource Server, Data Redis, Cache, Spring for Apache Kafka, Actuator, Flyway, PostgreSQL driver, Lombok (optional) |
| Tests | JUnit 5, Mockito, AssertJ, spring-security-test, Testcontainers (integration only), JaCoCo |
| Frontend | React + TypeScript + Vite, React Router, TanStack Query, `react-oidc-context` + `oidc-client-ts` |
| Frontend tests | Vitest + React Testing Library + jsdom |
| Auth | **Amazon Cognito** User Pool (Authorization Code + PKCE). Backend is a JWT resource server. No home-made password storage. |
| DB | PostgreSQL 16 — Amazon RDS in prod, Docker container locally |
| Cache / rate limit | Redis 7 (container) |
| Messaging | Apache Kafka (single-node KRaft container) |
| Reverse proxy | Nginx (serves the React build + proxies `/api` to Spring Boot) |
| Edge | **Amazon API Gateway HTTP API** → EC2 (gives HTTPS URL + throttling) |
| Hosting | One EC2 instance (Amazon Linux 2023, t3.medium, ap-south-1) running Docker Compose |
| Runtime image | Amazon Corretto 21 (AWS's JDK) |

Match APIs to the Spring Boot version actually in `pom.xml` (e.g. Boot 3.4+ uses
`@MockitoBean`, not `@MockBean`; Boot 4 renamed some starters and Kafka JSON serializers).
Check the version before writing config.

---

## 3. Architecture

```
Browser
  │ HTTPS
  ▼
API Gateway (HTTP API, $default stage, throttling, adds X-Origin-Verify header)
  │ HTTP
  ▼
EC2 :80 ── Nginx ──┬── /            → React static build (SPA fallback to index.html)
                   └── /api/**      → backend:8080 (Spring Boot)
                                        ├── PostgreSQL (RDS)        source of truth
                                        ├── Redis                   cache, rate limit, idempotency
                                        └── Kafka                   domain events → async consumer
Cognito User Pool ── issues JWTs; React logs in via hosted/managed login; backend validates JWT
```

Same origin for UI and API → **no CORS needed in prod**. (Vite dev server proxies `/api` locally.)

### Repo layout
```
/backend            Spring Boot app
/frontend           React app
/infra
  docker-compose.yml        prod-like stack (nginx, backend, redis, kafka [, postgres profile])
  docker-compose.dev.yml    local deps only (postgres, redis, kafka) with ports on 127.0.0.1
  nginx/default.conf.template
.env.example        every env var, fake values, committed
.env                real values, NEVER committed
README.md
CLAUDE.md
```

### Backend package layout (feature-based)
```
com.apnbf5.<app>
  config/        SecurityConfig, RedisConfig, KafkaConfig, CacheConfig, WebConfig
  common/        error handling (ProblemDetail), RequestIdFilter, base DTOs
  security/      CurrentUser helper (reads Cognito `sub` from JWT), rate limiter
  <feature>/     XController, XService, XRepository, X (entity), dto/, events/
```
Layering: Controller (HTTP only, DTOs in/out) → Service (business logic, transactions) →
Repository. Controllers never touch repositories or entities directly. Entities never leave
the service layer — map to `record` DTOs.

---

## 4. Coding conventions

- DTOs are Java `record`s with Bean Validation annotations (`@NotBlank`, `@Size`, `@Email`, ...).
  Every `@RequestBody` is `@Valid`.
- Constructor injection only (`final` fields). No field `@Autowired`.
- `@Transactional` on service methods that write; `@Transactional(readOnly = true)` on reads.
- `spring.jpa.open-in-view=false`. `ddl-auto=validate`. **Schema changes only via Flyway**
  (`src/main/resources/db/migration/V1__init.sql`, `V2__...`). Never edit an applied migration.
- IDs: `UUID`. Timestamps: `Instant` / `timestamptz`.
- API paths: `/api/v1/<plural-noun>`. Use proper status codes (201 + Location on create,
  204 on delete, 404, 409, 422/400 for validation).
- Pagination on list endpoints (`Pageable`, max page size 50).
- Errors: one `@RestControllerAdvice` returning `ProblemDetail` (RFC 7807). Never return stack
  traces or exception messages from internals.
- Config from env vars only (see §9). No hardcoded URLs, secrets, or regions.
- Logging: SLF4J, include `requestId` via MDC. **Never log tokens, passwords, or full request bodies.**
- Frontend: TypeScript strict mode, one `api.ts` client that attaches the access token,
  TanStack Query for server state, small components, no `any`.

---

## 5. Security requirements (all mandatory)

### Authentication / authorization
- Spring Security as **OAuth2 resource server** validating Cognito JWTs:
  `spring.security.oauth2.resourceserver.jwt.issuer-uri=https://cognito-idp.<region>.amazonaws.com/<userPoolId>`
- Accept **access tokens only**. Add a custom `JwtDecoder` with validators for:
  issuer (default), `token_use == "access"`, and `client_id == ${COGNITO_CLIENT_ID}`
  (Cognito access tokens carry `client_id`, not `aud`).
- `SecurityFilterChain`: stateless sessions, CSRF disabled (bearer tokens, no cookies),
  `/actuator/health` and `/api/v1/public/**` permitAll, `/api/**` authenticated,
  `anyRequest().denyAll()`.
- **Ownership checks**: every user-owned row stores `owner_sub` (the JWT `sub`). Services
  always filter by the current user's `sub`. Never trust a user id sent in the request body
  or path for authorization. Accessing another user's resource → 404 (don't leak existence).
- Frontend uses Authorization Code + PKCE via `react-oidc-context`. No client secret in the
  SPA. Cognito app client must be a public client (no secret).

### Input / output
- Validate all input (Bean Validation + service-level checks). Limit string lengths.
- JPA/parameterized queries only; never build SQL/JPQL by string concatenation.
- `server.error.include-stacktrace=never`, `include-message=never`.
- Escape/never `dangerouslySetInnerHTML` in React.

### Secrets
- Secrets only in `.env` (gitignored) or AWS SSM Parameter Store. `.env.example` has fake values.
- `.gitignore` must include `.env`, `*.pem`, `target/`, `node_modules/`, `dist/`, `.idea/` (except shared run configs).
- Claude: **never read, print, or commit `.env` or any real credential.** If you need a value, ask.

### Infrastructure
- Only Nginx publishes a port (80) on EC2. Postgres/Redis/Kafka/backend are on the internal
  Docker network only. Dev compose binds ports to `127.0.0.1` only.
- Redis runs with `--requirepass ${REDIS_PASSWORD}`.
- Containers run as non-root. Multi-stage Dockerfiles. Pin image major versions.
- Actuator exposes **only** `health` (`management.endpoints.web.exposure.include=health`,
  `show-details=never`).
- Nginx: `server_tokens off`, security headers (X-Content-Type-Options nosniff,
  X-Frame-Options DENY, Referrer-Policy strict-origin-when-cross-origin, a basic
  Content-Security-Policy that allows Cognito domain for connect-src), `client_max_body_size 5m`,
  `limit_req` on `/api/`, and rejects requests missing the `X-Origin-Verify` secret header
  when `ORIGIN_CHECK=on` (so the EC2 IP can't bypass API Gateway).
- API Gateway: stage throttling (e.g. rate 20 rps, burst 50).
- EC2: IAM **instance role** (no access keys on the box), SSH closed (use SSM Session Manager)
  or SSH only from the team's IP. RDS security group allows 5432 **only from the EC2 security group**.
- Rate limiting in the app (Redis) on expensive endpoints → HTTP 429 with `Retry-After`.

---

## 6. Redis — exactly these three jobs

1. **Read cache**: `@EnableCaching` + `RedisCacheManager` with JSON serialization
   (`GenericJackson2JsonRedisSerializer` or the Jackson serializer matching the Boot version —
   **not** JDK serialization), default TTL 10 min, key prefix `app:`. `@Cacheable` on the
   read-heavy GETs from §1, `@CacheEvict` on the writes that change them. Cache keys must
   include the owner `sub` for user-specific data.
2. **Rate limiter**: fixed-window counter (`INCR` + `EXPIRE`) per `sub` per endpoint group,
   implemented as a `HandlerInterceptor`. Config: `app.rate-limit.requests-per-minute`.
3. **Kafka consumer idempotency**: `SET processed:<eventId> 1 NX EX 86400`; skip if it already exists.

If Redis is down, the cache must fail open (log + continue), not break requests.

---

## 7. Kafka — one real event flow, done properly

- Topic(s) declared as `NewTopic` beans: `<app>.<entity>.events`, 3 partitions, replication 1
  (single broker). Dead-letter topic `<same>.DLT`.
- Event envelope (record): `eventId (UUID)`, `type` (e.g. `ENTITY_CREATED`), `version` (int),
  `occurredAt (Instant)`, `ownerSub`, `payload` (small DTO — never the JPA entity).
- Message key = aggregate id (keeps ordering per entity).
- **Publish only after the DB transaction commits**: service publishes a Spring application
  event; a `@TransactionalEventListener(phase = AFTER_COMMIT)` sends it with `KafkaTemplate`.
  (A transactional outbox is the stricter pattern — mention it in the README as future work.)
- Producer: `acks=all`, `enable.idempotence=true`, JSON value serializer with
  type headers off.
- Consumer: `@KafkaListener` with a group id, JSON deserializer with a fixed default type and
  **trusted packages limited to our own package (never `*`)**.
  `DefaultErrorHandler` with a `FixedBackOff` (3 retries, 1 s) + `DeadLetterPublishingRecoverer`
  to the `.DLT` topic. Validation/deserialization errors go straight to DLT (not retried).
- Consumer is **idempotent** (Redis, §6.3) and does the async job from §1.
- The core user flow must still work if the consumer is slow or down.

---

## 8. Nginx

`infra/nginx/default.conf.template` (official nginx image renders `/etc/nginx/templates/*.template`
with envsubst; only defined env vars are substituted):

```nginx
server_tokens off;
limit_req_zone $binary_remote_addr zone=api:10m rate=20r/s;

map $http_x_origin_verify $origin_ok { default 0; "${ORIGIN_SECRET}" 1; }

upstream backend { server backend:8080; keepalive 16; }

server {
    listen 80;
    client_max_body_size 5m;

    set $origin_check "${ORIGIN_CHECK}:$origin_ok";
    if ($origin_check = "on:0") { return 403; }

    add_header X-Content-Type-Options nosniff always;
    add_header X-Frame-Options DENY always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    add_header Content-Security-Policy "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.amazoncognito.com https://cognito-idp.${AWS_REGION}.amazonaws.com; frame-ancestors 'none'" always;

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;

    location /api/ {
        limit_req zone=api burst=40 nodelay;
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Request-Id $request_id;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_read_timeout 25s;   # API Gateway HTTP API times out at 30 s
    }

    location = /actuator/health { proxy_pass http://backend; }
    location /actuator/ { return 404; }

    location / {
        root /usr/share/nginx/html;
        try_files $uri /index.html;
    }
}
```

Note: behind API Gateway `$binary_remote_addr` is the gateway's IP, so the main per-client
throttling is API Gateway + the per-user Redis limiter; nginx `limit_req` is a backstop.

---

## 9. Environment variables (`.env.example`)

```
AWS_REGION=ap-south-1
DB_URL=jdbc:postgresql://postgres:5432/app
DB_USER=app
DB_PASS=change-me
REDIS_HOST=redis
REDIS_PASSWORD=change-me
KAFKA_BOOTSTRAP=kafka:9092
COGNITO_ISSUER=https://cognito-idp.ap-south-1.amazonaws.com/ap-south-1_XXXXXXX
COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxx
ORIGIN_CHECK=on
ORIGIN_SECRET=long-random-string
# frontend (build-time, Vite)
VITE_COGNITO_AUTHORITY=https://cognito-idp.ap-south-1.amazonaws.com/ap-south-1_XXXXXXX
VITE_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxx
VITE_COGNITO_DOMAIN=https://<prefix>.auth.ap-south-1.amazoncognito.com
VITE_REDIRECT_URI=http://localhost:5173/
```

Local dev (backend run from IntelliJ): `DB_URL=jdbc:postgresql://localhost:5432/app`,
`REDIS_HOST=localhost`, `KAFKA_BOOTSTRAP=localhost:29092`, `ORIGIN_CHECK=off`.

---

## 10. Docker

- **backend/Dockerfile**: stage 1 `maven:3.9-eclipse-temurin-21` → `./mvnw -B -DskipTests package`
  (tests run separately); stage 2 `amazoncorretto:21-alpine`, create non-root user, copy jar,
  `ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"`, `EXPOSE 8080`, `HEALTHCHECK` on
  `/actuator/health` (install `wget`/`curl` or use a tiny check).
- **frontend/Dockerfile**: stage 1 `node:22-alpine` → `npm ci && npm run build` with `VITE_*`
  build args; stage 2 `nginx:1.27-alpine` with `dist/` in `/usr/share/nginx/html` and the
  template in `/etc/nginx/templates/`. This image *is* the nginx service.
- **Kafka service** (both compose files), image `apache/kafka:4.0.0` (or newer 4.x):
  ```yaml
  environment:
    KAFKA_NODE_ID: 1
    KAFKA_PROCESS_ROLES: broker,controller
    KAFKA_LISTENERS: INTERNAL://:9092,EXTERNAL://:29092,CONTROLLER://:9093
    KAFKA_ADVERTISED_LISTENERS: INTERNAL://kafka:9092,EXTERNAL://localhost:29092
    KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: INTERNAL:PLAINTEXT,EXTERNAL:PLAINTEXT,CONTROLLER:PLAINTEXT
    KAFKA_INTER_BROKER_LISTENER_NAME: INTERNAL
    KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER
    KAFKA_CONTROLLER_QUORUM_VOTERS: 1@kafka:9093
    KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
    KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 1
    KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 1
    KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS: 0
    KAFKA_AUTO_CREATE_TOPICS_ENABLE: "false"
    KAFKA_HEAP_OPTS: "-Xms384m -Xmx384m"
  ```
  Dev compose publishes `127.0.0.1:29092:29092`; prod compose publishes nothing.
- Memory limits in prod compose (t3.medium = 4 GB): backend 900m, kafka 768m, redis 128m,
  nginx 64m, (postgres 512m only if not using RDS).
- Every service: `restart: unless-stopped`, healthchecks, `depends_on` with `condition: service_healthy`.
- `postgres` service in prod compose sits behind `profiles: ["local-db"]` (prod uses RDS).

---

## 11. Testing rules (Definition of Done includes tests)

Run `./mvnw test` (unit, fast, no Docker) before every commit; it must pass.
Integration tests are tagged `@Tag("integration")` and run with `./mvnw verify -Pintegration`.

Required coverage:
- **Service layer** (`@ExtendWith(MockitoExtension.class)`): happy path, validation failure,
  not found, **other user's resource → not found**, and that the domain event is published.
- **Controllers** (`@WebMvcTest` + `@MockitoBean` services + `spring-security-test`):
  - 401 without a token
  - 200/201 with `jwt().jwt(j -> j.subject("user-1").claim("client_id", ...))`
  - 400 on invalid body (check ProblemDetail shape)
  - provide a mock `JwtDecoder` so the slice doesn't call Cognito
- **Kafka**: unit test the after-commit publisher (mock `KafkaTemplate`, verify key + envelope);
  unit test consumer logic incl. the "duplicate eventId is skipped" path.
- **Redis**: unit test the rate limiter (mock `StringRedisTemplate`/`ValueOperations`):
  under limit → allowed, over limit → 429, first hit sets expiry.
- **Integration (if time)**: one Testcontainers test (Postgres + Kafka + Redis) for the core flow.
- **Frontend**: Vitest + RTL for the main form (validation + submit) and one list view (renders data from a mocked API).
- JaCoCo report enabled; aim ≥ 70 % line coverage on `service` packages.

Test naming: `methodName_condition_expectedResult`. Use AssertJ. No `Thread.sleep` in unit tests.

---

## 12. Definition of Done for any task

1. Code compiles, `./mvnw test` and `npm test -- --run` pass.
2. New service logic has unit tests; new endpoints have controller tests incl. 401.
3. No secrets, no `TODO`s that break the flow, no commented-out code dumps.
4. Flyway migration added if schema changed.
5. `README.md` updated if setup/env vars changed.
6. Commit with a conventional message (`feat:`, `fix:`, `test:`, `chore:`, `docs:`) and push.

---

## 13. How to work with the team (for Claude)

- Start each task with a short plan (files to touch, tests to add). Keep changes small.
- Prefer finishing one vertical slice over scaffolding many half-features.
- Don't add libraries beyond §2 without asking.
- If something is taking too long (e.g. Kafka wiring > 1 hour), say so and suggest the
  simplest working fallback.
- After each phase, print: what's done, how to run it, what's next.
