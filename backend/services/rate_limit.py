import threading
import time
from collections import deque


class RateLimiter:
    """No maximo `limit` chamadas por janela de `seconds`."""

    def __init__(self, limit, seconds=60, clock=time.monotonic):
        self.limit = limit
        self.seconds = seconds
        self._clock = clock
        self._calls = deque()
        self._lock = threading.Lock()

    def allow(self):
        with self._lock:
            now = self._clock()
            while self._calls and now - self._calls[0] >= self.seconds:
                self._calls.popleft()
            if len(self._calls) >= self.limit:
                return False
            self._calls.append(now)
            return True
