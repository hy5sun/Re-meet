package com.comment.webcut.module.avatar.infrastructure;

import com.comment.webcut.module.avatar.domain.Pose;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PoseJpaRepository extends JpaRepository<Pose, UUID> {}
