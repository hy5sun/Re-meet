package com.comment.webcut.module.avatar.infrastructure;

import com.comment.webcut.module.avatar.domain.AvatarVideo;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AvatarVideoJpaRepository extends JpaRepository<AvatarVideo, UUID> {}
