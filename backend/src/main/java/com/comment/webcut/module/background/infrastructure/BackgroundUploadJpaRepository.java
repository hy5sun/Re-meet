package com.comment.webcut.module.background.infrastructure;

import com.comment.webcut.module.background.domain.BackgroundUpload;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface BackgroundUploadJpaRepository extends JpaRepository<BackgroundUpload, UUID> {
}
