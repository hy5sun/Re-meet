package com.comment.webcut.module.shoot.infrastructure;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.shoot.domain.CutParticipantPlacement;

public interface CutParticipantPlacementsJpaRepository
	extends JpaRepository<CutParticipantPlacement, UUID> {}
