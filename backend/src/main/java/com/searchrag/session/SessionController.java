package com.searchrag.session;

import com.searchrag.model.ChatMessage;
import com.searchrag.model.ChatSession;
import com.searchrag.repository.ChatMessageRepository;
import com.searchrag.repository.ChatSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/sessions")
@RequiredArgsConstructor
public class SessionController {

    private final ChatSessionRepository sessionRepository;
    private final ChatMessageRepository messageRepository;

    @GetMapping
    public List<ChatSession> listSessions() {
        return sessionRepository.findAllByOrderByCreatedAtDesc();
    }

    @PostMapping
    public ResponseEntity<ChatSession> createSession(@RequestBody(required = false) Map<String, String> body) {
        ChatSession session = new ChatSession();
        if (body != null && body.containsKey("title")) {
            session.setTitle(body.get("title"));
        } else {
            session.setTitle("New Chat");
        }
        return ResponseEntity.ok(sessionRepository.save(session));
    }

    @GetMapping("/{id}/history")
    public ResponseEntity<List<ChatMessage>> getHistory(@PathVariable UUID id) {
        if (!sessionRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(messageRepository.findBySessionIdOrderByCreatedAtAsc(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSession(@PathVariable UUID id) {
        if (!sessionRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        sessionRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
