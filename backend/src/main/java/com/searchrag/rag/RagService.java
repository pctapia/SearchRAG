package com.searchrag.rag;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.client.advisor.vectorstore.QuestionAnswerAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

@Service
@RequiredArgsConstructor
@Slf4j
public class RagService {

    private final ChatClient chatClient;
    private final VectorStore vectorStore;
    private final ChatMemory chatMemory;

    public Flux<String> streamAnswer(String question, String sessionId) {
        log.info("Processing question for session {}: {}", sessionId, question);
        return chatClient.prompt()
            .advisors(new QuestionAnswerAdvisor(vectorStore))
            .advisors(MessageChatMemoryAdvisor.builder(chatMemory).conversationId(sessionId).build())
            .user(question)
            .stream()
            .content();
    }
}
