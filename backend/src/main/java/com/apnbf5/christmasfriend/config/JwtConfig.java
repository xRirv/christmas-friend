package com.apnbf5.christmasfriend.config;

import com.apnbf5.christmasfriend.security.CognitoAccessTokenValidator;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

@Configuration
public class JwtConfig {

    /** Uses Cognito's fixed JWKS path, so startup does not depend on reaching Cognito. */
    @Bean
    JwtDecoder jwtDecoder(@Value("${app.cognito.issuer}") String issuer,
                          @Value("${app.cognito.client-id}") String clientId) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(issuer + "/.well-known/jwks.json").build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer(issuer), new CognitoAccessTokenValidator(clientId)));
        return decoder;
    }
}
