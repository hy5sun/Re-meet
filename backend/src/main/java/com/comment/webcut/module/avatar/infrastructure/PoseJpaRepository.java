package com.comment.webcut.module.avatar.infrastructure;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.avatar.domain.Pose;

public interface PoseJpaRepository extends JpaRepository<Pose, UUID> {}
