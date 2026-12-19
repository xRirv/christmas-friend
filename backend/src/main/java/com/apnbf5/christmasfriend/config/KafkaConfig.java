package com.apnbf5.christmasfriend.config;

import com.apnbf5.christmasfriend.draw.InvalidEventException;
import com.apnbf5.christmasfriend.group.events.GroupEvent;
import java.util.Map;
import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.serialization.ByteArraySerializer;
import org.apache.kafka.common.serialization.Serializer;
import org.springframework.boot.kafka.autoconfigure.DefaultKafkaProducerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.core.DefaultKafkaProducerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.kafka.support.serializer.DelegatingByTypeSerializer;
import org.springframework.kafka.support.serializer.JacksonJsonSerializer;
import org.springframework.util.backoff.FixedBackOff;

@Configuration
public class KafkaConfig {

    public static final String TOPIC = "christmas-friend.group.events";
    public static final String DEAD_LETTER_TOPIC = TOPIC + ".DLT";
    private static final int PARTITIONS = 3;

    @Bean
    NewTopic groupEvents() {
        return TopicBuilder.name(TOPIC).partitions(PARTITIONS).replicas(1).build();
    }

    @Bean
    NewTopic groupEventsDeadLetters() {
        return TopicBuilder.name(DEAD_LETTER_TOPIC).partitions(PARTITIONS).replicas(1).build();
    }

    /** Events go out as JSON; records that could not be parsed reach the dead-letter topic as their raw bytes. */
    @Bean
    DefaultKafkaProducerFactoryCustomizer producerSerializers() {
        return KafkaConfig::useEventSerializers;
    }

    @SuppressWarnings("unchecked")
    private static void useEventSerializers(DefaultKafkaProducerFactory<?, ?> factory) {
        Serializer<Object> serializer = new DelegatingByTypeSerializer(Map.of(
                byte[].class, new ByteArraySerializer(),
                GroupEvent.class, new JacksonJsonSerializer<GroupEvent>().noTypeInfo()));
        ((DefaultKafkaProducerFactory<String, Object>) factory).setValueSerializer(serializer);
    }

    /** Three retries a second apart, then the dead-letter topic. Bad payloads skip the retries. */
    @Bean
    DefaultErrorHandler kafkaErrorHandler(KafkaTemplate<?, ?> template) {
        DeadLetterPublishingRecoverer recoverer = new DeadLetterPublishingRecoverer(template,
                (record, error) -> new TopicPartition(DEAD_LETTER_TOPIC, record.partition()));
        DefaultErrorHandler handler = new DefaultErrorHandler(recoverer, new FixedBackOff(1000L, 3));
        handler.addNotRetryableExceptions(InvalidEventException.class);
        return handler;
    }
}
