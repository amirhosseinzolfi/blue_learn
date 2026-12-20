import os
import math
import json
import time
from typing import List, Optional
from langchain_core.embeddings import Embeddings
from langchain_openai import OpenAIEmbeddings
<<<<<<< HEAD
from app.config import settings, get_env_api_key, get_env_base_url
=======
from app.config import settings
>>>>>>> 3b8093f3fdc3b733b0cde56689d16a9e9cf6f8f5
from app.logger import logger

try:
    from langchain_ollama import OllamaEmbeddings
except ImportError:
    OllamaEmbeddings = None

_ollama_available = OllamaEmbeddings is not None

class DynamicFallbackEmbeddings(Embeddings):
    """
    Attempts Ollama embeddings first (if installed/running); falls back to
<<<<<<< HEAD
    OpenAI-compatible AvalAI embeddings using user key first, then .env AVALAI_API_KEY.
    """
    def __init__(self, google_api_key: Optional[str] = None):
        user_key = google_api_key.strip() if google_api_key and google_api_key.strip() else ""
        self.api_key = user_key or get_env_api_key()
        self.base_url = get_env_base_url()
        self.ollama_model = "nomic-embed-text-v2-moe:latest"
        self.avalai_model = os.getenv("AVALAI_EMBEDDING_MODEL", settings.avalai_embedding_model or "text-embedding-3-small")
=======
    OpenAI-compatible AvalAI embeddings using user key or AVALAI_API_KEY.
    """
    def __init__(self, google_api_key: Optional[str] = None):
        self.api_key = (
            (google_api_key.strip() if google_api_key and google_api_key.strip() else None)
            or (os.getenv("AVALAI_API_KEY") or settings.avalai_api_key or "").strip()
        )
        self.base_url = (os.getenv("AVALAI_BASE_URL") or settings.avalai_base_url or "https://api.avalai.ir/v1").strip()
        self.ollama_model = "nomic-embed-text-v2-moe:latest"
        self.avalai_model = os.getenv("AVALAI_EMBEDDING_MODEL", "text-embedding-3-small")
>>>>>>> 3b8093f3fdc3b733b0cde56689d16a9e9cf6f8f5

    def _get_ollama(self):
        if OllamaEmbeddings is None:
            raise RuntimeError("langchain-ollama is not installed")
        return OllamaEmbeddings(model=self.ollama_model)

    def _get_avalai(self) -> OpenAIEmbeddings:
        if not self.api_key:
            raise ValueError("AvalAI API key is missing. Set AVALAI_API_KEY or add a key in Settings.")
        return OpenAIEmbeddings(
            model=self.avalai_model,
            api_key=self.api_key,
            base_url=self.base_url,
        )

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        global _ollama_available
        if _ollama_available:
            try:
                # Attempt Ollama
                embedder = self._get_ollama()
                return embedder.embed_documents(texts)
            except Exception as e:
                logger.log_error(f"Ollama document embedding failed ({str(e)}). Falling back to AvalAI...")
                _ollama_available = False
                
        try:
            embedder = self._get_avalai()
            return embedder.embed_documents(texts)
        except Exception as e_inner:
            logger.log_error(f"Fallback AvalAI embedding also failed: {str(e_inner)}")
            raise e_inner

    def embed_query(self, text: str) -> List[float]:
        global _ollama_available
        if _ollama_available:
            try:
                # Attempt Ollama
                embedder = self._get_ollama()
                return embedder.embed_query(text)
            except Exception as e:
                logger.log_error(f"Ollama query embedding failed ({str(e)}). Falling back to AvalAI...")
                _ollama_available = False
                
        try:
            embedder = self._get_avalai()
            return embedder.embed_query(text)
        except Exception as e_inner:
            logger.log_error(f"Fallback AvalAI embedding also failed: {str(e_inner)}")
            raise e_inner

def get_embeddings_model(google_api_key: Optional[str] = None) -> Embeddings:
    """Returns the unified dynamic fallback embedding model."""
    return DynamicFallbackEmbeddings(google_api_key=google_api_key)

def calculate_cosine_similarity(v1: List[float], v2: List[float]) -> float:
    """Calculates the standard mathematical cosine similarity coefficient between two vector dimensions."""
    dot_product = sum(a * b for a, b in zip(v1, v2))
    mag1 = math.sqrt(sum(a * a for a in v1))
    mag2 = math.sqrt(sum(b * b for b in v2))
    if mag1 == 0 or mag2 == 0:
        return 0.0
    return dot_product / (mag1 * mag2)

def semantic_search_logs(query: str, logs_with_vectors: List[dict], top_k: int = 3, google_api_key: Optional[str] = None) -> str:
    """
    Performs standard, lightweight vector comparisons against all historical logs.
    Utilizes DynamicFallbackEmbeddings to obtain query representations.
    """
    logger.log_process_start("Semantic Vector Search", f"Searching past memories for: '{query}'")
    start_time = time.time()
    
    try:
        embedder = get_embeddings_model(google_api_key=google_api_key)
        query_vector = embedder.embed_query(query)
        
        scored_logs = []
        for log in logs_with_vectors:
            if not log.get('vector'):
                continue
            similarity = calculate_cosine_similarity(query_vector, log['vector'])
            scored_logs.append((similarity, log))
            
        # Sort descending (most relevant first)
        scored_logs.sort(key=lambda x: x[0], reverse=True)
        top_logs = scored_logs[:top_k]
        
        context_str = ""
        logger.log_info("--- Top Semantic Memory Results ---")
        for idx, (score, log) in enumerate(top_logs):
            logger.log_info(f"Memory {idx+1} [Score: {score:.3f}]: {log['title']}")
            if score > 0.65:  # Similarity threshold to filter out irrelevant history
                context_str += f"- Past Session '{log['title']}': {log['text']}\n"
                
        logger.log_process_end("Semantic Vector Search", time.time() - start_time)
        return context_str if context_str else "No highly relevant past memories found."
    except Exception as e:
        logger.log_error(f"Semantic Search Failed: {str(e)}")
        return "Memory retrieval unavailable."
