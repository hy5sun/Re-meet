package com.comment.webcut.module.video.infrastructure;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.video.domain.AvatarVideo;

public interface AvatarVideoJpaRepository extends JpaRepository<AvatarVideo, UUID> {}
