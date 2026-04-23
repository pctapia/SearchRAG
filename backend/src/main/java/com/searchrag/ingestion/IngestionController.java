package com.searchrag.ingestion;

import com.searchrag.model.DocumentStatus;
import com.searchrag.repository.DocumentStatusRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class IngestionController {

    private final DocumentIngestionService ingestionService;
    private final DocumentStatusRepository documentStatusRepository;

    @PostMapping("/ingest")
    public ResponseEntity<Map<String, Object>> ingest(@RequestParam("file") MultipartFile file) throws java.io.IOException {
        byte[] fileBytes = file.getBytes(); // read before async releases the temp file

        DocumentStatus docStatus = new DocumentStatus();
        docStatus.setFilename(file.getOriginalFilename());
        docStatus.setStatus("processing");
        documentStatusRepository.save(docStatus);

        ingestionService.ingest(fileBytes, file.getOriginalFilename(), docStatus.getId());

        return ResponseEntity.accepted().body(Map.of(
            "id", docStatus.getId(),
            "filename", file.getOriginalFilename(),
            "status", "processing"
        ));
    }

    @GetMapping("/{id}/status")
    public ResponseEntity<DocumentStatus> getStatus(@PathVariable UUID id) {
        return documentStatusRepository.findById(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }
}
