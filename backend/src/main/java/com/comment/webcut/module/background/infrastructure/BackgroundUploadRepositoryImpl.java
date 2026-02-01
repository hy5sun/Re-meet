package com.comment.webcut.module.background.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.background.domain.BackgroundUpload;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class BackgroundUploadRepositoryImpl implements BackgroundUploadRepository {

	private final BackgroundUploadJpaRepository jpaRepository;

	@Override
	public BackgroundUpload save(BackgroundUpload upload) {
		return jpaRepository.save(upload);
	}

	@Override
	public Optional<BackgroundUpload> findByBackgroundPreviewId(UUID backgroundPreviewId) {
		return jpaRepository.findByBackgroundPreviewId(backgroundPreviewId);
	}
}
