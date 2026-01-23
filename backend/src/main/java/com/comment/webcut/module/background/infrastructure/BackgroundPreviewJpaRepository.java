package com.comment.webcut.module.background.infrastructure;

import com.comment.webcut.module.background.domain.BackgroundPreview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface BackgroundPreviewJpaRepository extends JpaRepository<BackgroundPreview, UUID> {
}
