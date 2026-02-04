from datetime import datetime, timedelta
from typing import Optional, Any, Dict
import hashlib
import json


class SimpleCache:
    """
    간단한 메모리 캐시 (TTL 지원)

    중복 쿼리를 방지하여 성능 개선
    """

    def __init__(self, default_ttl_seconds: int = 60):
        """
        Args:
            default_ttl_seconds: 기본 캐시 유효 시간 (초)
        """
        self._cache: Dict[str, Dict[str, Any]] = {}
        self.default_ttl = default_ttl_seconds

    def _generate_key(self, *args, **kwargs) -> str:
        """캐시 키 생성"""
        key_data = json.dumps({
            'args': args,
            'kwargs': kwargs
        }, sort_keys=True, default=str)
        return hashlib.md5(key_data.encode()).hexdigest()

    def get(self, key: str) -> Optional[Any]:
        """캐시에서 데이터 가져오기"""
        if key not in self._cache:
            return None

        cache_entry = self._cache[key]
        expire_time = cache_entry['expire_time']

        # 만료 확인
        if datetime.now() > expire_time:
            del self._cache[key]
            print(f"[캐시 만료] 키: {key[:8]}...")
            return None

        print(f"[캐시 히트] 키: {key[:8]}...")
        return cache_entry['data']

    def set(self, key: str, data: Any, ttl_seconds: Optional[int] = None):
        """캐시에 데이터 저장"""
        ttl = ttl_seconds if ttl_seconds is not None else self.default_ttl
        expire_time = datetime.now() + timedelta(seconds=ttl)

        self._cache[key] = {
            'data': data,
            'expire_time': expire_time,
            'created_at': datetime.now()
        }
        print(f"[캐시 저장] 키: {key[:8]}..., TTL: {ttl}초")

    def clear(self):
        """모든 캐시 삭제"""
        count = len(self._cache)
        self._cache.clear()
        print(f"[캐시 전체 삭제] {count}개 항목 삭제됨")

    def remove(self, key: str):
        """특정 캐시 삭제"""
        if key in self._cache:
            del self._cache[key]
            print(f"[캐시 삭제] 키: {key[:8]}...")

    def get_stats(self) -> Dict[str, Any]:
        """캐시 통계 반환"""
        now = datetime.now()
        valid_entries = sum(
            1 for entry in self._cache.values()
            if entry['expire_time'] > now
        )

        return {
            'total_entries': len(self._cache),
            'valid_entries': valid_entries,
            'expired_entries': len(self._cache) - valid_entries
        }


# 싱글톤 캐시 인스턴스
dashboard_cache = SimpleCache(default_ttl_seconds=60)
