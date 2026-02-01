package com.comment.webcut.module.background.infrastructure;

import java.util.Optional;
import java.util.UUID;

import com.comment.webcut.module.background.domain.BackgroundColor;

public interface BackgroundColorRepository {

	BackgroundColor save(BackgroundColor color);

	Optional<BackgroundColor> findByBackgroundPreviewId(UUID backgroundPreviewId);
}
