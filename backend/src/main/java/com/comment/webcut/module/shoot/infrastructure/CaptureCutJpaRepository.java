package com.comment.webcut.module.shoot.infrastructure;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.shoot.domain.CaptureCut;

public interface CaptureCutJpaRepository extends JpaRepository<CaptureCut, UUID> {}
