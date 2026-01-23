package com.comment.webcut.module.avatar.infrastructure;

import com.comment.webcut.module.avatar.domain.AvatarVideo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface AvatarVideoJpaRepository extends JpaRepository<AvatarVideo, UUID> {
}
