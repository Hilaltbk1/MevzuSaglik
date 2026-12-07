
from __future__ import annotations

import threading
import time
from langchain_core.embeddings import Embeddings
from backend.logger import logger


COOLDOWN_SECONDS = 300  # 5 dakika

_state_lock = threading.Lock()
_open_until = 0.0


class EmbeddingCircuitOpenError(RuntimeError):
    """Embedding servisi devre dışıyken hızlı başarısızlık."""


def _is_open() -> bool:
    with _state_lock:
        return time.monotonic() < _open_until


def _trip(err: Exception) -> None:
    global _open_until

    with _state_lock:
        _open_until = time.monotonic() + COOLDOWN_SECONDS

    logger.error(
        f"Embedding devresi acildi ({COOLDOWN_SECONDS}s): "
        f"{type(err).__name__}: {err}"
    )


def _check() -> None:
    with _state_lock:
        kalan = int(_open_until - time.monotonic())

    if kalan > 0:
        raise EmbeddingCircuitOpenError(
            f"Embedding servisi gecici olarak devre disi, "
            f"~{kalan} sn sonra tekrar denenecek."
        )


def _on_error(e: Exception) -> None:
    msg = str(e).lower()

    trip_keywords = (
        "429",
        "403",
        "quota",
        "prepayment",
        "resource_exhausted",
        "permission_denied",
        "timed out",
        "timeout",
    )

    if any(keyword in msg for keyword in trip_keywords):
        _trip(e)

        raise EmbeddingCircuitOpenError(
            f"Embedding servisi gecici olarak devre disi: {e}"
        ) from e

    # Devreyi açmayı gerektirmeyen hatalar orijinal haliyle yükseltilir.
    raise e


class GuardedEmbeddings(Embeddings):

    def __init__(self, inner):
        self._inner = inner

    def embed_query(self, text):
        _check()

        try:
            return self._inner.embed_query(text)

        except EmbeddingCircuitOpenError:
            raise

        except Exception as e:
            _on_error(e)

    def embed_documents(self, texts):
        _check()

        try:
            return self._inner.embed_documents(texts)

        except EmbeddingCircuitOpenError:
            raise

        except Exception as e:
            _on_error(e)

    async def aembed_query(self, text):
        _check()

        try:
            return await self._inner.aembed_query(text)

        except EmbeddingCircuitOpenError:
            raise

        except Exception as e:
            _on_error(e)

    async def aembed_documents(self, texts):
        _check()

        try:
            return await self._inner.aembed_documents(texts)

        except EmbeddingCircuitOpenError:
            raise

        except Exception as e:
            _on_error(e)

    def __getattr__(self, name):
        if name == "_inner":
            raise AttributeError(name)
        return getattr(self._inner, name)
