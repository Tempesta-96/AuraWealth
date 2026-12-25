"""Measure worker preprocessing of two synthetic BMPs larger than 100 MiB.

This is not an HTTP upload or model-comprehension benchmark.
"""
from pathlib import Path
from time import perf_counter
from tempfile import TemporaryDirectory
import json
from PIL import Image
from services.vision_service import prepare_image


def run():
    results = []
    with TemporaryDirectory() as directory:
        for idx, color in enumerate(('red', 'blue')):
            path = Path(directory) / f'fixture-{idx}.bmp'
            with Image.new('RGB', (6000,6000), color) as image: image.save(path)
            start = perf_counter()
            image, metadata = prepare_image(path)
            try:
                assert metadata['size_bytes'] > 100*1024*1024
                assert image.width <= 1536 and image.height <= 1536
                metadata['elapsed_ms'] = round((perf_counter()-start)*1000,2)
                results.append(metadata)
            finally: image.close()
    return {'scope':'Pillow preprocessing only; no HTTP, model comprehension, or concurrent client experience measured.', 'images':results}


if __name__ == '__main__':
    report = run()
    print(json.dumps(report, indent=2))
    Path('evaluation/large_image_results.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
