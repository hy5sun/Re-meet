"""
Gemini API 키 로테이션 매니저
- Round-Robin으로 키를 분산 사용
- 429 에러 발생 시 해당 키를 cooldown 등록
- Cooldown 기간 동안 해당 키 스킵
"""
import time
import threading
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class APIKeyManager:
    def __init__(self, api_keys: list[str], cooldown_seconds: int = 60):
        """
        Args:
            api_keys: Gemini API 키 목록
            cooldown_seconds: 429 에러 발생 후 키를 비활성화할 시간 (초)
        """
        if not api_keys:
            raise ValueError("최소 1개 이상의 API 키가 필요합니다.")

        self._keys = api_keys
        self._cooldown_seconds = cooldown_seconds
        self._current_index_by_scope: dict[str, int] = {}
        self._cooldown_until_by_scope: dict[str, dict[str, float]] = {}  # scope -> (key -> cooldown 종료 timestamp)
        self._lock = threading.Lock()

        logger.info(f"APIKeyManager 초기화: {len(api_keys)}개의 키 등록됨")

    def get_key(self, scope: str = "default") -> str:
        """
        사용 가능한 다음 API 키를 반환한다. (Round-Robin + Cooldown 스킵)

        Returns:
            사용할 API 키

        Raises:
            RuntimeError: 모든 키가 cooldown 상태일 때
        """
        with self._lock:
            now = time.time()
            attempts = 0
            current_index = self._current_index_by_scope.get(scope, 0)
            cooldown_until = self._cooldown_until_by_scope.setdefault(scope, {})

            while attempts < len(self._keys):
                key = self._keys[current_index]
                current_index = (current_index + 1) % len(self._keys)

                # Cooldown 체크
                cooldown_end = cooldown_until.get(key, 0)
                if now >= cooldown_end:
                    # Cooldown 해제된 키가 있으면 정리
                    if key in cooldown_until:
                        del cooldown_until[key]
                        logger.info(f"API 키 cooldown 해제({scope}): ...{key[-8:]}")

                    self._current_index_by_scope[scope] = current_index
                    logger.debug(f"API 키 선택({scope}): ...{key[-8:]}")
                    return key

                attempts += 1

            # 모든 키가 cooldown 상태
            # 가장 빨리 해제될 키를 찾아서 대기 시간 계산
            self._current_index_by_scope[scope] = current_index
            min_wait = min(cooldown_until.values()) - now
            raise RuntimeError(
                f"모든 API 키가 cooldown 상태입니다(scope={scope}). "
                f"약 {min_wait:.1f}초 후에 재시도해주세요."
            )

    def mark_rate_limited(self, key: str, scope: str = "default") -> None:
        """
        특정 키를 cooldown 상태로 등록한다. (429 에러 발생 시 호출)

        Args:
            key: rate limit에 걸린 API 키
        """
        with self._lock:
            cooldown_end = time.time() + self._cooldown_seconds
            cooldown_until = self._cooldown_until_by_scope.setdefault(scope, {})
            cooldown_until[key] = cooldown_end
            logger.warning(
                f"API 키 cooldown 등록({scope}): ...{key[-8:]} "
                f"({self._cooldown_seconds}초 동안 비활성화)"
            )

    @property
    def key_count(self) -> int:
        """등록된 전체 키 개수를 반환한다."""
        return len(self._keys)

    def get_available_count(self) -> int:
        """현재 사용 가능한 키 개수를 반환한다. (default scope 기준)"""
        now = time.time()
        cooldown_until = self._cooldown_until_by_scope.get("default", {})
        available = sum(
            1 for key in self._keys
            if now >= cooldown_until.get(key, 0)
        )
        return available

    def reset_cooldowns(self, scope: str | None = None) -> None:
        """
        모든 키의 cooldown 상태를 초기화한다.
        새 모델로 전환할 때 호출하여 모든 키를 다시 사용할 수 있게 한다.
        """
        with self._lock:
            if scope is None:
                total = sum(len(v) for v in self._cooldown_until_by_scope.values())
                self._cooldown_until_by_scope.clear()
                self._current_index_by_scope.clear()
                if total > 0:
                    logger.info(f"API 키 cooldown 전체 초기화: {total}개 키 해제됨")
                return

            cooldown_until = self._cooldown_until_by_scope.get(scope)
            if not cooldown_until:
                self._current_index_by_scope.pop(scope, None)
                return

            count = len(cooldown_until)
            cooldown_until.clear()
            self._current_index_by_scope[scope] = 0
            logger.info(f"API 키 cooldown 초기화({scope}): {count}개 키 해제됨")

    def get_status(self) -> dict:
        """키 매니저 상태를 반환한다."""
        with self._lock:
            now = time.time()

            scopes: dict[str, dict] = {}
            for scope, cooldowns in self._cooldown_until_by_scope.items():
                available = sum(1 for key in self._keys if now >= cooldowns.get(key, 0))
                scopes[scope] = {
                    "total_keys": len(self._keys),
                    "available_keys": available,
                    "cooldown_keys": [
                        {
                            "key": f"...{key[-8:]}",
                            "remaining_seconds": round(end_time - now, 1),
                        }
                        for key, end_time in cooldowns.items()
                        if end_time > now
                    ],
                }

            if scopes:
                available_keys = min(scope["available_keys"] for scope in scopes.values())
            else:
                available_keys = len(self._keys)

            # key별로 cooldown이 잡힌 scope를 보여준다(디버깅용)
            cooldown_keys = []
            for key in self._keys:
                entries = []
                for scope, cooldowns in self._cooldown_until_by_scope.items():
                    end_time = cooldowns.get(key, 0)
                    if end_time > now:
                        entries.append(
                            {
                                "scope": scope,
                                "remaining_seconds": round(end_time - now, 1),
                            }
                        )
                if entries:
                    cooldown_keys.append({"key": f"...{key[-8:]}", "scopes": entries})

            return {
                "total_keys": len(self._keys),
                "available_keys": available_keys,
                "scopes": scopes,
                "cooldown_keys": cooldown_keys,
            }


# 싱글톤 인스턴스 (config에서 초기화)
_manager: Optional[APIKeyManager] = None


def init_manager(api_keys: list[str], cooldown_seconds: int = 60) -> APIKeyManager:
    """API 키 매니저를 초기화한다."""
    global _manager
    _manager = APIKeyManager(api_keys, cooldown_seconds)
    return _manager


def get_manager() -> APIKeyManager:
    """API 키 매니저 인스턴스를 반환한다."""
    if _manager is None:
        raise RuntimeError("APIKeyManager가 초기화되지 않았습니다. init_manager()를 먼저 호출하세요.")
    return _manager
