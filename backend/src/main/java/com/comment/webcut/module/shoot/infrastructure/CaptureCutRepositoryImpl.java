package com.comment.webcut.module.shoot.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.shoot.domain.CaptureCut;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class CaptureCutRepositoryImpl implements CaptureCutRepository {

	private final CaptureCutJpaRepository captureCutJpaRepository;

	@Override
	public CaptureCut save(CaptureCut captureCut) {
		return captureCutJpaRepository.save(captureCut);
	}

	@Override
	public Optional<CaptureCut> findLatestByRoomId(UUID roomId) {
		return captureCutJpaRepository.findLatestByRoomId(roomId);
	}

	@Override
	public Integer findMaxCutIndexByRoomId(UUID roomId) {
		return captureCutJpaRepository.findMaxCutIndexByRoomId(roomId);
	}
}
