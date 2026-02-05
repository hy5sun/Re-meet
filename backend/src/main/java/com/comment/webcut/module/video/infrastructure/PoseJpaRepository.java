package com.comment.webcut.module.video.infrastructure;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.comment.webcut.module.video.domain.Pose;

@Repository
public interface PoseJpaRepository extends JpaRepository<Pose, UUID> {}
