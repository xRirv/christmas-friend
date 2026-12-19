package com.apnbf5.christmasfriend.draw;

import com.apnbf5.christmasfriend.draw.dto.AssignmentDto;
import com.apnbf5.christmasfriend.draw.dto.DrawStatusDto;
import com.apnbf5.christmasfriend.security.CurrentUser;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/groups/{id}")
public class DrawController {

    private final DrawService service;
    private final CurrentUser currentUser;

    public DrawController(DrawService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @PostMapping("/draw")
    @ResponseStatus(HttpStatus.ACCEPTED)
    DrawStatusDto draw(@PathVariable UUID id) {
        return service.requestDraw(id, currentUser.sub());
    }

    @GetMapping("/status")
    DrawStatusDto status(@PathVariable UUID id) {
        return service.status(id, currentUser.sub());
    }

    @GetMapping("/assignment")
    AssignmentDto assignment(@PathVariable UUID id) {
        return service.myAssignment(id, currentUser.sub());
    }
}
