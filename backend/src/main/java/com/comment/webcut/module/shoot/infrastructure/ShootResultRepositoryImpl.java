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
	public Optional<ShootResult> findByRoomId(UUID roomId) {
		return shootResultJpaRepository.findByRoomId(roomId);
	}

	@Override
	public List<ShootResult> findAllByRoomIdIn(List<UUID> roomIds) {
		return shootResultJpaRepository.findAllByRoomIdIn(roomIds);
	}
}
