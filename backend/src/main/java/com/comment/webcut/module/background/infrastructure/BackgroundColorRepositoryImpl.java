package com.comment.webcut.module.background.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.background.domain.BackgroundColor;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class BackgroundColorRepositoryImpl implements BackgroundColorRepository {

	private final BackgroundColorJpaRepository jpaRepository;

	@Override
	public BackgroundColor save(BackgroundColor color) {
		return jpaRepository.save(color);
	}

	@Override
	public Optional<BackgroundColor> findByBackgroundPreviewId(UUID backgroundPreviewId) {
		return jpaRepository.findByBackgroundPreviewId(backgroundPreviewId);
	}
}
