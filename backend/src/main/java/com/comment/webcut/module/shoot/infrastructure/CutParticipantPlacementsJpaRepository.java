package com.comment.webcut.module.shoot.infrastructure;

import com.comment.webcut.module.shoot.domain.CutParticipantPlacement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface CutParticipantPlacementsJpaRepository extends JpaRepository<CutParticipantPlacement, UUID> {
}
