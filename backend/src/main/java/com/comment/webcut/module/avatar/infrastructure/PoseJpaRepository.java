package com.comment.webcut.module.avatar.infrastructure;

import com.comment.webcut.module.avatar.domain.Pose;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface PoseJpaRepository extends JpaRepository<Pose, UUID> {
}
