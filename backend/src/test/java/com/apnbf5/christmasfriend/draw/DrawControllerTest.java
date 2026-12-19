package com.apnbf5.christmasfriend.draw;

import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.apnbf5.christmasfriend.ControllerTest;
import com.apnbf5.christmasfriend.common.ConflictException;
import com.apnbf5.christmasfriend.common.ForbiddenException;
import com.apnbf5.christmasfriend.common.NotFoundException;
import com.apnbf5.christmasfriend.draw.dto.AssignmentDto;
import com.apnbf5.christmasfriend.draw.dto.DrawStatusDto;
import com.apnbf5.christmasfriend.group.GroupStatus;
import com.apnbf5.christmasfriend.security.RateLimiter;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

@WebMvcTest(DrawController.class)
@ControllerTest
class DrawControllerTest {

    private static final UUID ID = UUID.randomUUID();

    @Autowired MockMvc mvc;
    @MockitoBean DrawService service;
    @MockitoBean RateLimiter limiter;
    @MockitoBean JwtDecoder jwtDecoder;

    private static RequestPostProcessor user() {
        return jwt().jwt(j -> j.subject("user-1").claim("client_id", "test"));
    }

    @Test
    void endpoints_withoutToken_are401() throws Exception {
        mvc.perform(post("/api/v1/groups/{id}/draw", ID)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/groups/{id}/status", ID)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/groups/{id}/assignment", ID)).andExpect(status().isUnauthorized());
    }

    @Test
    void draw_owner_returns202AndUsesDrawLimit() throws Exception {
        when(service.requestDraw(ID, "user-1")).thenReturn(new DrawStatusDto(GroupStatus.DRAWING, null));
        mvc.perform(post("/api/v1/groups/{id}/draw", ID).with(user())).andExpect(status().isAccepted())
                .andExpect(jsonPath("$.status").value("DRAWING"))
                .andExpect(jsonPath("$.failureReason").doesNotExist());
        verify(limiter).check(eq("draw"), eq("user-1"), anyInt());
    }

    @Test
    void draw_rejected_mapsToStatusCodes() throws Exception {
        when(service.requestDraw(ID, "user-1")).thenThrow(new ForbiddenException("no"), new ConflictException("no"));
        mvc.perform(post("/api/v1/groups/{id}/draw", ID).with(user())).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/groups/{id}/draw", ID).with(user())).andExpect(status().isConflict());
    }

    @Test
    void assignment_drawn_returnsOnlyTheRecipient() throws Exception {
        when(service.myAssignment(ID, "user-1"))
                .thenReturn(new AssignmentDto("Ravi", "Books", 500, LocalDate.of(2026, 12, 24)));
        mvc.perform(get("/api/v1/groups/{id}/assignment", ID).with(user())).andExpect(status().isOk())
                .andExpect(jsonPath("$.receiverDisplayName").value("Ravi"))
                .andExpect(jsonPath("$.length()").value(4));
    }

    @Test
    void assignment_notDrawn_is404() throws Exception {
        when(service.myAssignment(ID, "user-1")).thenThrow(new NotFoundException("No assignment yet."));
        mvc.perform(get("/api/v1/groups/{id}/assignment", ID).with(user())).andExpect(status().isNotFound());
    }
}
