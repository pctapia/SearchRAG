package com.searchrag.rag;

import lombok.RequiredArgsConstructor;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ChatController {

    private final RagService ragService;
    private final VectorStore vectorStore;

    @GetMapping(value = "/chat", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<String> chat(
        @RequestParam String question,
        @RequestParam String sessionId
    ) {
        return ragService.streamAnswer(question, sessionId);
    }

    @GetMapping("/search")
    public List<Map<String, Object>> search(@RequestParam String query) {
        List<Document> docs = vectorStore.similaritySearch(
            SearchRequest.builder().query(query).topK(4).similarityThreshold(0.0).build()
        );
        return docs.stream().map(d -> Map.of(
            "content", d.getText(),
            "metadata", d.getMetadata()
        )).toList();
    }
}
