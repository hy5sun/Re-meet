package com.comment.webcut.module.background.infrastructure;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.background.domain.BackgroundPreview;

public interface BackgroundPreviewJpaRepository extends JpaRepository<BackgroundPreview, UUID> {

	List<BackgroundPreview> findByRoomIdOrderByCreatedAtDesc(UUID roomId);

	Optional<BackgroundPreview> findFirstByRoomIdOrderByCreatedAtDesc(UUID roomId);
}
