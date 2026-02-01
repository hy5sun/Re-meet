package com.comment.webcut.module.background.infrastructure;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.comment.webcut.module.background.domain.BackgroundPreview;

public interface BackgroundPreviewRepository {

	BackgroundPreview save(BackgroundPreview preview);

	Optional<BackgroundPreview> findById(UUID id);

	List<BackgroundPreview> findByRoomIdOrderByCreatedAtDesc(UUID roomId);

	Optional<BackgroundPreview> findFirstByRoomIdOrderByCreatedAtDesc(UUID roomId);
}
