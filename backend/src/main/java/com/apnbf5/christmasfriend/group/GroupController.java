package com.apnbf5.christmasfriend.group;

import com.apnbf5.christmasfriend.group.dto.CreateGroupRequest;
import com.apnbf5.christmasfriend.group.dto.GroupDto;
import com.apnbf5.christmasfriend.group.dto.GroupSummaryDto;
import com.apnbf5.christmasfriend.group.dto.JoinGroupRequest;
import com.apnbf5.christmasfriend.group.dto.MemberDto;
import com.apnbf5.christmasfriend.group.dto.WishlistRequest;
import com.apnbf5.christmasfriend.security.CurrentUser;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PagedModel;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/groups")
public class GroupController {

    private final GroupService service;
    private final CurrentUser currentUser;

    public GroupController(GroupService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @PostMapping
    ResponseEntity<GroupDto> create(@Valid @RequestBody CreateGroupRequest request) {
        GroupDto group = service.create(request, currentUser.sub());
        return ResponseEntity.created(URI.create("/api/v1/groups/" + group.id())).body(group);
    }

    @GetMapping
    PagedModel<GroupSummaryDto> list(Pageable pageable) {
        return new PagedModel<>(service.listMine(currentUser.sub(), pageable));
    }

    @GetMapping("/{id}")
    GroupDto get(@PathVariable UUID id) {
        return service.get(id, currentUser.sub());
    }

    @PostMapping("/join")
    GroupDto join(@Valid @RequestBody JoinGroupRequest request) {
        return service.join(request, currentUser.sub());
    }

    @GetMapping("/{id}/me")
    MemberDto me(@PathVariable UUID id) {
        return service.me(id, currentUser.sub());
    }

    @PutMapping("/{id}/me/wishlist")
    MemberDto updateWishlist(@PathVariable UUID id, @Valid @RequestBody WishlistRequest request) {
        return service.updateWishlist(id, request.wishlist(), currentUser.sub());
    }

    @DeleteMapping("/{id}/members/{memberId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removeMember(@PathVariable UUID id, @PathVariable UUID memberId) {
        service.removeMember(id, memberId, currentUser.sub());
    }

    @PutMapping("/{id}/members/{memberId}/organiser")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void makeOrganiser(@PathVariable UUID id, @PathVariable UUID memberId) {
        service.makeOrganiser(id, memberId, currentUser.sub());
    }

    @DeleteMapping("/{id}/members/{memberId}/organiser")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removeOrganiser(@PathVariable UUID id, @PathVariable UUID memberId) {
        service.removeOrganiser(id, memberId, currentUser.sub());
    }

    @DeleteMapping("/{id}/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void leave(@PathVariable UUID id) {
        service.leave(id, currentUser.sub());
    }
}
