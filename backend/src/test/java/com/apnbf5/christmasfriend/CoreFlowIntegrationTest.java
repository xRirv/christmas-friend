package com.apnbf5.christmasfriend;

import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.apnbf5.christmasfriend.config.KafkaConfig;
import com.apnbf5.christmasfriend.draw.StuckDrawSweeper;
import com.jayway.jsonpath.JsonPath;
import java.time.Duration;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.clients.consumer.KafkaConsumer;
import org.apache.kafka.clients.producer.KafkaProducer;
import org.apache.kafka.clients.producer.ProducerConfig;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.apache.kafka.common.serialization.StringSerializer;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.kafka.KafkaContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** The real flow over HTTP, Postgres, Redis and Kafka. Only the token signature is faked. */
@Tag("integration")
@SpringBootTest(properties = {
        "DB_URL=unused", "DB_USER=unused", "DB_PASS=unused", "REDIS_HOST=unused", "REDIS_PASSWORD=unused",
        "KAFKA_BOOTSTRAP=unused", "COGNITO_ISSUER=https://issuer.invalid", "COGNITO_CLIENT_ID=test"})
@AutoConfigureMockMvc
class CoreFlowIntegrationTest {

    @TestConfiguration(proxyBeanMethods = false)
    static class Containers {
        @Bean
        @ServiceConnection
        PostgreSQLContainer postgres() {
            return new PostgreSQLContainer("postgres:16-alpine");
        }

        @Bean
        @ServiceConnection
        KafkaContainer kafka() {
            return new KafkaContainer("apache/kafka:4.0.0");
        }

        @Bean
        @ServiceConnection(name = "redis")
        GenericContainer<?> redis() {
            return new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);
        }
    }

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired StringRedisTemplate redis;
    @Autowired StuckDrawSweeper sweeper;
    @Autowired KafkaContainer kafka;

    private MockHttpServletResponse call(MockHttpServletRequestBuilder request, String sub, String body)
            throws Exception {
        request.with(jwt().jwt(j -> j.subject(sub)));
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        return mvc.perform(request).andReturn().getResponse();
    }

    private String createGroup(String owner) throws Exception {
        MockHttpServletResponse created = call(post("/api/v1/groups"), owner, """
                {"name":"Hostel B","budgetInr":500,"exchangeDate":"%s","displayName":"%s"}
                """.formatted(LocalDate.now().plusDays(2), owner));
        assertThat(created.getStatus()).isEqualTo(201);
        return created.getContentAsString();
    }

    private int join(String code, String sub) throws Exception {
        return call(post("/api/v1/groups/join"), sub,
                "{\"joinCode\":\"%s\",\"displayName\":\"%s\"}".formatted(code, sub)).getStatus();
    }

    private String statusOf(String url, String sub) throws Exception {
        return JsonPath.read(call(get(url + "/status"), sub, null).getContentAsString(), "$.status");
    }

    @Test
    void coreFlow_createJoinDrawReveal_everyoneGetsOneSecretRecipient() throws Exception {
        String group = createGroup("asha");
        String url = "/api/v1/groups/" + JsonPath.read(group, "$.id");
        String code = JsonPath.read(group, "$.joinCode");

        // Cache the group, then check that joining evicts it.
        assertThat(call(get(url), "asha", null).getStatus()).isEqualTo(200);
        assertThat(redis.keys("app:groups*")).isNotEmpty();
        assertThat(join(code, "ravi")).isEqualTo(200);
        assertThat(join(code, "ravi")).isEqualTo(409);
        assertThat(call(post(url + "/draw"), "asha", null).getStatus()).as("only two members").isEqualTo(409);
        assertThat(join(code, "meera")).isEqualTo(200);
        assertThat((int) JsonPath.read(call(get(url), "asha", null).getContentAsString(), "$.memberCount")).isEqualTo(3);

        List<String> people = List.of("asha", "ravi", "meera");
        for (String person : people) {
            assertThat(call(put(url + "/me/wishlist"), person, "{\"wishlist\":\"gift for " + person + "\"}")
                    .getStatus()).isEqualTo(200);
        }

        assertThat(call(get(url), "stranger", null).getStatus()).isEqualTo(404);
        assertThat(call(get(url + "/assignment"), "asha", null).getStatus()).as("not drawn yet").isEqualTo(404);
        assertThat(call(post(url + "/draw"), "ravi", null).getStatus()).as("not the owner").isEqualTo(403);
        assertThat(call(post(url + "/draw"), "asha", null).getStatus()).isEqualTo(202);
        await().atMost(20, SECONDS).until(() -> statusOf(url, "ravi").equals("DRAWN"));

        Map<String, String> pairs = new HashMap<>();
        for (String giver : people) {
            String mine = call(get(url + "/assignment"), giver, null).getContentAsString();
            String receiver = JsonPath.read(mine, "$.receiverDisplayName");
            assertThat((String) JsonPath.read(mine, "$.receiverWishlist")).isEqualTo("gift for " + receiver);
            pairs.put(giver, receiver);
        }
        assertThat(pairs.values()).containsExactlyInAnyOrderElementsOf(people);
        assertThat(pairs).allSatisfy((giver, receiver) -> assertThat(giver).isNotEqualTo(receiver));

        // A wishlist edit after the draw must reach the giver despite the cached assignment.
        call(put(url + "/me/wishlist"), pairs.get("asha"), "{\"wishlist\":\"changed my mind\"}");
        assertThat((String) JsonPath.read(call(get(url + "/assignment"), "asha", null).getContentAsString(),
                "$.receiverWishlist")).isEqualTo("changed my mind");

        assertThat(call(get(url + "/assignment"), "stranger", null).getStatus()).isEqualTo(404);
        assertThat(call(post(url + "/draw"), "asha", null).getStatus()).as("already drawn").isEqualTo(409);
        assertThat(join(code, "late")).as("closed after the draw").isEqualTo(409);
        assertThat((String) JsonPath.read(call(get(url), "asha", null).getContentAsString(), "$.status"))
                .isEqualTo("DRAWN");
        assertThat((int) JsonPath.read(call(get("/api/v1/groups"), "ravi", null).getContentAsString(),
                "$.page.totalElements")).isEqualTo(1);
    }

    @Test
    void organisers_canShareTheRoleAndLeave_untilTheDraw() throws Exception {
        String group = createGroup("creator");
        String url = "/api/v1/groups/" + JsonPath.read(group, "$.id");
        String code = JsonPath.read(group, "$.joinCode");
        assertThat(join(code, "helper")).isEqualTo(200);
        assertThat(join(code, "guest")).isEqualTo(200);
        String helper = JsonPath.read(call(get(url + "/me"), "helper", null).getContentAsString(), "$.id");
        String creator = JsonPath.read(call(get(url + "/me"), "creator", null).getContentAsString(), "$.id");
        String helperRole = url + "/members/" + helper + "/organiser";

        assertThat(call(delete(url + "/me"), "creator", null).getStatus()).as("only organiser").isEqualTo(409);
        assertThat(call(put(helperRole), "guest", null).getStatus()).as("not an organiser").isEqualTo(403);
        assertThat(call(put(helperRole), "stranger", null).getStatus()).isEqualTo(404);
        assertThat((boolean) JsonPath.read(call(get(url), "helper", null).getContentAsString(), "$.isOwner")).isFalse();
        assertThat(call(put(helperRole), "creator", null).getStatus()).isEqualTo(204);

        // The cached group must show the new role, join code included.
        String seen = call(get(url), "helper", null).getContentAsString();
        assertThat((boolean) JsonPath.read(seen, "$.isOwner")).isTrue();
        assertThat((String) JsonPath.read(seen, "$.joinCode")).isEqualTo(code);
        assertThat((boolean) JsonPath.read(call(get("/api/v1/groups"), "helper", null).getContentAsString(),
                "$.content[0].isOwner")).isTrue();
        assertThat(call(delete(url + "/members/" + creator + "/organiser"), "helper", null).getStatus())
                .as("the creator keeps the role").isEqualTo(409);

        assertThat(call(delete(url + "/me"), "creator", null).getStatus()).isEqualTo(204);
        assertThat(call(get(url), "creator", null).getStatus()).isEqualTo(404);
        assertThat(join(code, "third")).isEqualTo(200);
        assertThat(call(post(url + "/draw"), "helper", null).getStatus()).as("promoted organiser").isEqualTo(202);
        await().atMost(20, SECONDS).until(() -> statusOf(url, "guest").equals("DRAWN"));
        assertThat(call(delete(url + "/me"), "guest", null).getStatus()).as("after the draw").isEqualTo(409);

        String alone = createGroup("solo");
        String aloneUrl = "/api/v1/groups/" + JsonPath.read(alone, "$.id");
        assertThat(call(get(aloneUrl), "solo", null).getStatus()).isEqualTo(200);
        assertThat(call(delete(aloneUrl + "/me"), "solo", null).getStatus()).isEqualTo(204);
        assertThat(call(get(aloneUrl), "solo", null).getStatus()).isEqualTo(404);
        assertThat(join(JsonPath.read(alone, "$.joinCode"), "late")).as("the group is gone").isEqualTo(404);
    }

    @Test
    void sweep_lostDrawEvent_failsGroupSoOwnerCanRetry() throws Exception {
        String id = JsonPath.read(createGroup("lost-owner"), "$.id");
        jdbc.update("update exchange_group set status = 'DRAWING', draw_requested_at = now() - interval '5 minutes' "
                + "where id = ?", UUID.fromString(id));
        sweeper.sweep();
        assertThat(statusOf("/api/v1/groups/" + id, "lost-owner")).isEqualTo("FAILED");
    }

    @Test
    void consumer_unreadableMessage_goesToDeadLetterTopicAsIs() throws Exception {
        String servers = kafka.getBootstrapServers();
        try (var producer = new KafkaProducer<String, String>(
                Map.of(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, servers),
                new StringSerializer(), new StringSerializer())) {
            producer.send(new ProducerRecord<>(KafkaConfig.TOPIC, "k", "not json")).get();
        }
        try (var consumer = new KafkaConsumer<>(Map.<String, Object>of(
                ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, servers, ConsumerConfig.GROUP_ID_CONFIG, "dlt-check",
                ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "earliest"),
                new StringDeserializer(), new StringDeserializer())) {
            consumer.subscribe(List.of(KafkaConfig.DEAD_LETTER_TOPIC));
            await().atMost(20, SECONDS).untilAsserted(() ->
                    assertThat(consumer.poll(Duration.ofSeconds(1)).records(KafkaConfig.DEAD_LETTER_TOPIC))
                            .anySatisfy(r -> assertThat(r.value()).isEqualTo("not json")));
        }
    }
}
