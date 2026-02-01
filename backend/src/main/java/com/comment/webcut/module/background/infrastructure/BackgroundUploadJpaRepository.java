package com.comment.webcut.module.background.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.background.domain.BackgroundUpload;

public interface BackgroundUploadJpaRepository extends JpaRepository<BackgroundUpload, UUID> {

	Optional<BackgroundUpload> findByBackgroundPreviewId(UUID backgroundPreviewId);
}
