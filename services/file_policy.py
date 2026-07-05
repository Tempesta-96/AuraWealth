from pathlib import Path
from werkzeug.datastructures import FileStorage
from werkzeug.utils import secure_filename

IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}
AUDIO_EXTENSIONS = {".wav", ".mp3", ".m4a", ".ogg", ".flac", ".webm"}
TABLE_EXTENSIONS = IMAGE_EXTENSIONS | {".csv", ".xlsx"}
CHART_EXTENSIONS = IMAGE_EXTENSIONS | {".csv", ".xlsx", ".json"}

WORKAROUNDS = {
    "image": "Convert the file to PNG/JPG/WebP first, or export the visual page as an image before uploading.",
    "audio": "Convert the file to WAV/MP3/M4A/WebM first. For video, extract the audio track using ffmpeg.",
    "table": "Export the table as CSV/XLSX, or take a clear screenshot where all table grid lines and values are visible.",
    "chart": "Upload the underlying CSV/XLSX data where possible. If only an image is available, upload a high-resolution screenshot with visible axis labels and legend.",
}

def validate_file(file: FileStorage, allowed_extensions: set[str], feature: str) -> tuple[bool, str, str]:
    if not file or not file.filename:
        return False, "No file uploaded.", WORKAROUNDS.get(feature, "Upload a supported file type.")
    suffix = Path(file.filename).suffix.lower()
    if suffix not in allowed_extensions:
        return False, f"Unsupported file type '{suffix or 'unknown'}'.", WORKAROUNDS.get(feature, "Upload a supported file type.")
    return True, "", ""

def save_upload(file: FileStorage, upload_dir: str, prefix: str) -> str:
    Path(upload_dir).mkdir(parents=True, exist_ok=True)
    filename = secure_filename(file.filename)
    target = Path(upload_dir) / f"{prefix}_{filename}"
    file.save(target)
    return str(target)
