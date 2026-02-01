package com.comment.webcut.module.background.infrastructure;

import java.util.Optional;
import java.util.UUID;

import com.comment.webcut.module.background.domain.BackgroundUpload;

public interface BackgroundUploadRepository {

	BackgroundUpload save(BackgroundUpload upload);

	Optional<BackgroundUpload> findByBackgroundPreviewId(UUID backgroundPreviewId);
}
