package com.apnbf5.christmasfriend.group;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.apnbf5.christmasfriend.ControllerTest;
import com.apnbf5.christmasfriend.common.NotFoundException;
import com.apnbf5.christmasfriend.group.dto.GroupDto;
import com.apnbf5.christmasfriend.group.dto.GroupSummaryDto;
import com.apnbf5.christmasfriend.group.dto.MemberDto;
import com.apnbf5.christmasfriend.security.RateLimitExceededException;
import com.apnbf5.christmasfriend.security.RateLimiter;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.data.domain.PageImpl;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

@WebMvcTest(GroupController.class)
@ControllerTest
class GroupControllerTest {

    private static final UUID ID = UUID.randomUUID();
    private static final String VALID =
            "{\"name\":\"Hostel B\",\"budgetInr\":500,\"exchangeDate\":\"2026-12-24\",\"displayName\":\"Asha\"}";

    @Autowired MockMvc mvc;
    @MockitoBean GroupService service;
    @MockitoBean RateLimiter limiter;
    @MockitoBean JwtDecoder jwtDecoder;

    private static RequestPostProcessor user() {
        return jwt().jwt(j -> j.subject("user-1").claim("client_id", "test"));
    }

    private static GroupDto dto(String joinCode) {
        return new GroupDto(ID, "Hostel B", joinCode, 500, LocalDate.of(2026, 12, 24), GroupStatus.OPEN,
                joinCode != null, 1, List.of(new GroupDto.MemberSummary(UUID.randomUUID(), "Asha", joinCode != null)));
    }

    @Test
    void anyEndpoint_withoutToken_is401() throws Exception {
        mvc.perform(get("/api/v1/groups")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/groups").contentType(MediaType.APPLICATION_JSON).content(VALID))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(service);
    }

    @Test
    void create_valid_returns201WithLocation() throws Exception {
        when(service.create(any(), eq("user-1"))).thenReturn(dto("ABC234"));
        mvc.perform(post("/api/v1/groups").with(user()).contentType(MediaType.APPLICATION_JSON).content(VALID))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/v1/groups/" + ID))
                .andExpect(jsonPath("$.joinCode").value("ABC234"))
                .andExpect(jsonPath("$.isOwner").value(true));
    }

    @Test
    void create_invalidBody_returnsProblemDetailWithFieldErrors() throws Exception {
        mvc.perform(post("/api/v1/groups").with(user()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"  a \",\"budgetInr\":50,\"displayName\":\"Asha\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(header().string("Content-Type", MediaType.APPLICATION_PROBLEM_JSON_VALUE))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.budgetInr").exists())
                .andExpect(jsonPath("$.errors.exchangeDate").exists());
        verifyNoInteractions(service);
    }

    @Test
    void list_authenticated_returnsPage() throws Exception {
        when(service.listMine(eq("user-1"), any())).thenReturn(new PageImpl<>(List.of(new GroupSummaryDto(
                ID, "Hostel B", 500, LocalDate.of(2026, 12, 24), GroupStatus.OPEN, true, 4))));
        mvc.perform(get("/api/v1/groups").with(user())).andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].memberCount").value(4))
                .andExpect(jsonPath("$.page.totalElements").value(1));
    }

    @Test
    void get_asMember_omitsJoinCode() throws Exception {
        when(service.get(ID, "user-1")).thenReturn(dto(null));
        mvc.perform(get("/api/v1/groups/{id}", ID).with(user())).andExpect(status().isOk())
                .andExpect(jsonPath("$.joinCode").doesNotExist());
    }

    @Test
    void get_notVisible_returns404Problem() throws Exception {
        when(service.get(ID, "user-1")).thenThrow(new NotFoundException("Group not found."));
        mvc.perform(get("/api/v1/groups/{id}", ID).with(user())).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Group not found."));
    }

    @Test
    void join_overRateLimit_returns429WithRetryAfter() throws Exception {
        doThrow(new RateLimitExceededException(42)).when(limiter).check(eq("join"), eq("user-1"), anyInt());
        mvc.perform(post("/api/v1/groups/join").with(user()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"joinCode\":\"ABC234\",\"displayName\":\"Ravi\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "42"));
        verifyNoInteractions(service);
    }

    @Test
    void join_badCode_is400() throws Exception {
        mvc.perform(post("/api/v1/groups/join").with(user()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"joinCode\":\"O0I1\",\"displayName\":\"Ravi\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.joinCode").exists());
    }

    @Test
    void updateWishlist_valid_returnsMember() throws Exception {
        when(service.updateWishlist(ID, "Books", "user-1")).thenReturn(new MemberDto(UUID.randomUUID(), "Asha", "Books"));
        mvc.perform(put("/api/v1/groups/{id}/me/wishlist", ID).with(user())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"wishlist\":\"Books\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.wishlist").value("Books"));
    }

    @Test
    void removeMember_owner_returns204() throws Exception {
        UUID member = UUID.randomUUID();
        mvc.perform(delete("/api/v1/groups/{id}/members/{m}", ID, member).with(user()))
                .andExpect(status().isNoContent());
        verify(service).removeMember(ID, member, "user-1");
    }

    @Test
    void organiserRoleAndLeave_return204_andNeedAToken() throws Exception {
        UUID member = UUID.randomUUID();
        String role = "/api/v1/groups/{id}/members/{m}/organiser";
        mvc.perform(put(role, ID, member).with(user())).andExpect(status().isNoContent());
        verify(service).makeOrganiser(ID, member, "user-1");
        mvc.perform(delete(role, ID, member).with(user())).andExpect(status().isNoContent());
        verify(service).removeOrganiser(ID, member, "user-1");
        mvc.perform(delete("/api/v1/groups/{id}/me", ID).with(user())).andExpect(status().isNoContent());
        verify(service).leave(ID, "user-1");
        mvc.perform(put(role, ID, member)).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/v1/groups/{id}/me", ID)).andExpect(status().isUnauthorized());
    }
}
