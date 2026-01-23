package com.comment.webcut.module.shoot.infrastructure;

import com.comment.webcut.module.shoot.domain.CutParticipantPlacement;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CutParticipantPlacementsJpaRepository
    extends JpaRepository<CutParticipantPlacement, UUID> {}
