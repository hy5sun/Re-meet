package com.comment.webcut.module.video.infrastructure;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.comment.webcut.module.video.domain.Video;

@Repository
public interface VideoJpaRepository extends JpaRepository<Video, UUID> {
	Page<Video> findAllByAvatarId(UUID avatarId, Pageable pageable);

	void deleteAllByAvatarId(UUID avatarId);
}
