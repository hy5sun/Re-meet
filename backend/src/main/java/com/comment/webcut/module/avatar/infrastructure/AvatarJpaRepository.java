package com.comment.webcut.module.avatar.infrastructure;

import com.comment.webcut.module.avatar.domain.Avatar;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AvatarJpaRepository extends JpaRepository<Avatar, UUID> {}
