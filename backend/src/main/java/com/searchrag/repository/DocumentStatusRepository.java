package com.searchrag.repository;

import com.searchrag.model.DocumentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface DocumentStatusRepository extends JpaRepository<DocumentStatus, UUID> {
}
