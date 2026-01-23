package com.comment.webcut.module.shoot.infrastructure;

import com.comment.webcut.module.shoot.domain.CaptureCut;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface CaptureCutJpaRepository extends JpaRepository<CaptureCut, UUID> {
}
