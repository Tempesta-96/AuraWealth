from __future__ import annotations
from pathlib import Path

_asr = None

def _load_asr():
    global _asr
    if _asr is None:
        from transformers import pipeline
        _asr = pipeline("automatic-speech-recognition", model="openai/whisper-small")
    return _asr

def transcribe_audio(audio_path: str) -> dict:
    try:
        asr = _load_asr()
        result = asr(audio_path, return_timestamps=True)
        text = result["text"] if isinstance(result, dict) else str(result)
        chunks = result.get("chunks", []) if isinstance(result, dict) else []
    except Exception as exc:
        return {
            "file": Path(audio_path).name,
            "transcript": "",
            "speaker_count_estimate": None,
            "segments": [],
            "note": "ASR model unavailable locally. Install/download Whisper model dependencies, then retry.",
            "error": str(exc),
        }
    return {
        "file": Path(audio_path).name,
        "transcript": text.strip(),
        "speaker_count_estimate": estimate_speakers_from_segments(chunks),
        "segments": chunks[:80],
        "note": "Speaker diarization is heuristic unless pyannote.audio is configured with a token.",
    }

def transcribe_multiple(audio_paths: list[str]) -> dict:
    results = [transcribe_audio(path) for path in audio_paths]
    combined = "\n\n".join(f"[{r['file']}] {r.get('transcript', '')}" for r in results)
    return {"files": results, "combined_transcript": combined}

def estimate_speakers_from_segments(chunks: list[dict]) -> int | None:
    if not chunks:
        return None
    # Placeholder heuristic. Real diarization needs pyannote.audio or a speaker embedding pipeline.
    long_turns = sum(1 for c in chunks if len(c.get("text", "").split()) > 20)
    if len(chunks) >= 12 and long_turns >= 4:
        return 5
    if len(chunks) >= 8:
        return 3
    return 1

def analyze_many_speakers(transcript_payload: dict, min_speakers: int = 5) -> dict:
    transcript = transcript_payload.get("combined_transcript", "")
    speaker_count = max([r.get("speaker_count_estimate") or 1 for r in transcript_payload.get("files", [])] or [1])
    status = "supported" if speaker_count >= min_speakers else "needs_diarization_model"
    return {
        "speaker_count_estimate": speaker_count,
        "status": status,
        "summary": summarize_transcript(transcript),
        "workaround": "For accurate >4 speaker separation, configure pyannote.audio diarization and pass a Hugging Face token. The app currently transcribes all speech and provides a heuristic speaker estimate.",
    }

def summarize_transcript(text: str) -> str:
    words = text.split()
    if not words:
        return "No transcript generated."
    snippet = " ".join(words[:120])
    return f"Transcript captured. Opening content: {snippet}{'...' if len(words) > 120 else ''}"
