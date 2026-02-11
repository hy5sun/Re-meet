package com.comment.webcut.module.video.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import com.comment.webcut.module.video.domain.Video;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class VideoRepositoryImpl implements VideoRepository {

	private final VideoJpaRepository jpaRepository;
	private final VideoDslRepository dslRepository;

	@Override
	public Video save(Video video) {
		return jpaRepository.save(video);
	}

	@Override
	public Optional<Video> findById(UUID id) {
		return jpaRepository.findById(id);
	}

	@Override
	public void delete(Video video) {
		jpaRepository.delete(video);
	}

	@Override
	public Page<Video> findAllByAvatarId(UUID avatarId, Pageable pageable) {
		return jpaRepository.findAllByAvatarId(avatarId, pageable);
	}

	@Override
	public Page<Video> findAllByAvatarIdExcludingFailed(UUID avatarId, Pageable pageable) {
		return dslRepository.findAllByAvatarIdExcludingFailed(avatarId, pageable);
	}

	@Override
	public void deleteAllByAvatarId(UUID avatarId) {
		jpaRepository.deleteAllByAvatarId(avatarId);
	}
}
