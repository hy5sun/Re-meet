package com.comment.webcut.module.avatar.infrastructure;

import com.comment.webcut.module.avatar.domain.Avatar;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface AvatarJpaRepository extends JpaRepository<Avatar, UUID> {
}
