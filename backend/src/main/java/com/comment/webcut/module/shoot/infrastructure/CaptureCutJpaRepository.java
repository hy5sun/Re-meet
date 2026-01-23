package com.comment.webcut.module.shoot.infrastructure;

import com.comment.webcut.module.shoot.domain.CaptureCut;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CaptureCutJpaRepository extends JpaRepository<CaptureCut, UUID> {}
