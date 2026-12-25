"""Create a distributable ZIP containing only public, synthetic showcase files."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SHOWCASE = PROJECT_ROOT / 'static' / 'showcase'
PUBLIC_FILES = ('index.html', 'showcase.css', 'profiles.js', 'agents.js', 'lab.js',
                'engineering.js', 'sandbox.js', 'chat.js', 'playground.js',
                'engineering-view.js', 'sample-portfolio.csv', 'multimodal.js',
                'voice-diversification.wav', 'voice-risk.wav', 'voice-goals.wav')


def package(destination):
    destination = Path(destination)
    destination.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(destination, 'w', compression=ZIP_DEFLATED) as archive:
        for filename in PUBLIC_FILES:
            path = SHOWCASE / filename
            if not path.is_file() or path.is_symlink() or path.resolve().parent != SHOWCASE.resolve():
                raise ValueError(f'Invalid public asset: {filename}')
            archive.write(path, filename)
    return destination


if __name__ == '__main__':
    print(package(PROJECT_ROOT / 'dist' / 'aurawealth-showcase.zip'))
