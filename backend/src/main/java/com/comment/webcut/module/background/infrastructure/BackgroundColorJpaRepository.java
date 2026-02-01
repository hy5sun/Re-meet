package com.comment.webcut.module.background.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.background.domain.BackgroundColor;

public interface BackgroundColorJpaRepository extends JpaRepository<BackgroundColor, UUID> {

	Optional<BackgroundColor> findByBackgroundPreviewId(UUID backgroundPreviewId);
}
