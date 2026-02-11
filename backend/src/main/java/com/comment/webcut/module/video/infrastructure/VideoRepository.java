package com.comment.webcut.module.video.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.comment.webcut.module.video.domain.Video;

public interface VideoRepository {
	Video save(Video video);

	Optional<Video> findById(UUID id);

	void delete(Video video);

	Page<Video> findAllByAvatarId(UUID avatarId, Pageable pageable);

	Page<Video> findAllByAvatarIdExcludingFailed(UUID avatarId, Pageable pageable);

	void deleteAllByAvatarId(UUID avatarId);
}
