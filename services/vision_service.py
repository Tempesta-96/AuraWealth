from __future__ import annotations
from pathlib import Path
from PIL import Image

_captioner = None

def _load_captioner():
    global _captioner
    if _captioner is None:
        from transformers import pipeline
        _captioner = pipeline("image-to-text", model="Salesforce/blip-image-captioning-base")
    return _captioner

def understand_image(image_path: str, user_prompt: str = "") -> dict:
    image = Image.open(image_path).convert("RGB")
    width, height = image.size
    try:
        captioner = _load_captioner()
        result = captioner(image, max_new_tokens=80)
        caption = result[0].get("generated_text", "") if result else ""
    except Exception as exc:
        caption = "Image model unavailable locally. Fallback response uses file metadata only."
        return {
            "summary": caption,
            "details": {
                "filename": Path(image_path).name,
                "width": width,
                "height": height,
                "mode": image.mode,
                "error": str(exc),
            },
            "answer": "Install/download the optional BLIP vision model, then retry. The backend is already wired for async image understanding.",
        }
    answer = caption
    if user_prompt:
        answer = f"The image appears to show: {caption}. User question: {user_prompt}"
    return {
        "summary": caption,
        "details": {"filename": Path(image_path).name, "width": width, "height": height, "mode": image.mode},
        "answer": answer,
    }
