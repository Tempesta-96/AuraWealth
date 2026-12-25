from __future__ import annotations
from pathlib import Path
import uuid

def generate_voice_reply(text: str, output_dir: str) -> dict:
    Path(output_dir).mkdir(parents=True, exist_ok=True)
    filename = f"voice_reply_{uuid.uuid4().hex}.wav"
    output_path = Path(output_dir) / filename
    try:
        import pyttsx3
        engine = pyttsx3.init()
        engine.setProperty("rate", 165)
        engine.save_to_file(text, str(output_path))
        engine.runAndWait()
        if not output_path.exists() or output_path.stat().st_size == 0: raise RuntimeError('Voice generation returned no audio')
        return {"audio_filename": filename, "engine": "pyttsx3", "text": text}
    except Exception as exc:
        # Fallback: return text-to-speech browser instruction. Frontend can speak it with SpeechSynthesis.
        return {"audio_url": None, "engine": "browser_speech_synthesis_fallback", "text": text, "error": str(exc)}
