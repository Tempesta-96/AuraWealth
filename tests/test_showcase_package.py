from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from zipfile import ZipFile

from scripts.package_showcase import PUBLIC_FILES, package


class ShowcasePackageTests(TestCase):
    def test_export_contains_only_public_asset_allowlist(self):
        with TemporaryDirectory() as directory:
            destination = package(Path(directory) / 'showcase.zip')
            with ZipFile(destination) as archive:
                self.assertEqual(set(archive.namelist()), set(PUBLIC_FILES))
                self.assertIsNone(archive.testzip())
                self.assertIn(b'No account required', archive.read('index.html'))
                for name in archive.namelist():
                    self.assertNotIn('/', name)
                    self.assertNotIn('..', name)

    def test_public_page_references_only_packaged_scripts(self):
        import re
        with TemporaryDirectory() as directory:
            with ZipFile(package(Path(directory) / 'showcase.zip')) as archive:
                page = archive.read('index.html').decode('utf-8')
                scripts = re.findall(r'<script defer src="([^"]+)"', page)
                self.assertTrue(scripts)
                self.assertTrue(set(scripts) <= set(archive.namelist()))
                self.assertIn('showcase.css', archive.namelist())
                self.assertIn('sample-portfolio.csv', archive.namelist())
                self.assertIn('multimodal.js', archive.namelist())
                for name in ('voice-diversification.wav', 'voice-risk.wav', 'voice-goals.wav'):
                    self.assertIn(name, archive.namelist())
                    self.assertEqual(archive.read(name)[:4], b'RIFF')
