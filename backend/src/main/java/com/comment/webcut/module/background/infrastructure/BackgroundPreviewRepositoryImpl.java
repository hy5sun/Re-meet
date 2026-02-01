package com.comment.webcut.module.background.infrastructure;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.background.domain.BackgroundPreview;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class BackgroundPreviewRepositoryImpl implements BackgroundPreviewRepository {

	private final BackgroundPreviewJpaRepository jpaRepository;

	@Override
	public BackgroundPreview save(BackgroundPreview preview) {
		return jpaRepository.save(preview);
	}

	@Override
	public Optional<BackgroundPreview> findById(UUID id) {
		return jpaRepository.findById(id);
	}

	@Override
	public List<BackgroundPreview> findByRoomIdOrderByCreatedAtDesc(UUID roomId) {
		return jpaRepository.findByRoomIdOrderByCreatedAtDesc(roomId);
	}

	@Override
	public Optional<BackgroundPreview> findFirstByRoomIdOrderByCreatedAtDesc(UUID roomId) {
		return jpaRepository.findFirstByRoomIdOrderByCreatedAtDesc(roomId);
	}
}
