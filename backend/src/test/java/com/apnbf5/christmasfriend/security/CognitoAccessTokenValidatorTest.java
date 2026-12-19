package com.apnbf5.christmasfriend.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.security.oauth2.jwt.Jwt;

class CognitoAccessTokenValidatorTest {

    @ParameterizedTest
    @CsvSource({"access,our-client,false", "id,our-client,true", "access,other-client,true"})
    void validate_tokenUseAndClient_onlyOurAccessTokensPass(String use, String client, boolean rejected) {
        Jwt token = Jwt.withTokenValue("t").header("alg", "RS256")
                .claim("token_use", use).claim("client_id", client).build();
        assertThat(new CognitoAccessTokenValidator("our-client").validate(token).hasErrors()).isEqualTo(rejected);
    }
}
