package com.searchrag.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "document_status")
@Getter
@Setter
@NoArgsConstructor
public class DocumentStatus {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String filename;

    @Column(nullable = false)
    private String status; // processing | indexed | failed

    private Integer chunkCount;

    private String error;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();
}
