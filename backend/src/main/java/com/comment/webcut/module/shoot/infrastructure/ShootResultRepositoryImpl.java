package com.comment.webcut.module.shoot.infrastructure;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.shoot.domain.ShootResult;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class ShootResultRepositoryImpl implements ShootResultRepository {

	private final ShootResultJpaRepository shootResultJpaRepository;

	@Override
	public ShootResult save(ShootResult shootResult) {
		return shootResultJpaRepository.save(shootResult);
	}

	@Override
	public Optional<ShootResult> findByRoomIdAndMemberId(UUID roomId, UUID memberId) {
		return shootResultJpaRepository.findByRoomIdAndMemberId(roomId, memberId);
	}

	@Override
	public List<ShootResult> findAllByRoomId(UUID roomId) {
		return shootResultJpaRepository.findAllByRoomId(roomId);
	}

	@Override
	public List<ShootResult> findAllByRoomIdIn(List<UUID> roomIds) {
		return shootResultJpaRepository.findAllByRoomIdIn(roomIds);
	}

	@Override
	public List<ShootResult> findAllByMemberId(UUID memberId) {
		return shootResultJpaRepository.findAllByMemberId(memberId);
	}

	@Override
	public List<ShootResult> findAllByMemberIdOrderByCreatedAtDesc(UUID memberId) {
		return shootResultJpaRepository.findAllByMemberIdOrderByCreatedAtDesc(memberId);
	}
}
