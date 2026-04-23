package com.searchrag.ingestion;

import com.searchrag.model.DocumentStatus;
import com.searchrag.repository.DocumentStatusRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.document.Document;
import org.springframework.ai.reader.tika.TikaDocumentReader;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class DocumentIngestionService {

    private final VectorStore vectorStore;
    private final DocumentStatusRepository documentStatusRepository;

    private final TokenTextSplitter splitter = new TokenTextSplitter(512, 51, 5, 10000, true);

    @Async
    public void ingest(byte[] fileBytes, String filename, UUID documentId) {
        DocumentStatus status = documentStatusRepository.findById(documentId)
            .orElseThrow(() -> new IllegalArgumentException("Document not found: " + documentId));

        try {
            log.info("Starting ingestion for: {}", filename);
            ByteArrayResource resource = new ByteArrayResource(fileBytes) {
                @Override
                public String getFilename() {
                    return filename;
                }
            };
            List<Document> docs = new TikaDocumentReader(resource).get();
            List<Document> chunks = splitter.apply(docs);
            vectorStore.add(chunks);

            status.setStatus("indexed");
            status.setChunkCount(chunks.size());
            documentStatusRepository.save(status);
            log.info("Ingested {} chunks from: {}", chunks.size(), filename);
        } catch (Exception e) {
            log.error("Ingestion failed for: {}", filename, e);
            status.setStatus("failed");
            status.setError(e.getMessage());
            documentStatusRepository.save(status);
        }
    }
}
