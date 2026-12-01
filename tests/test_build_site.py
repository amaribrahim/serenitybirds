import os
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'assets' / 'serenity'


class BuildSiteTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.out = Path(self.tmp.name) / 'out'
        self.out.mkdir()
        (self.out / 'stale.txt').write_text('old')   # must be wiped
        subprocess.run(['bash', str(ROOT / 'tools' / 'build-site.sh'), str(self.out)], check=True, cwd=ROOT)

    def test_top_level_entries(self):
        self.assertEqual({p.name for p in self.out.iterdir()}, {'index.html', 'CNAME', '.nojekyll', 'assets'})

    def test_cname_and_index(self):
        self.assertEqual((self.out / 'CNAME').read_text().strip(), 'serenitybirds.com')
        self.assertEqual((self.out / 'index.html').read_bytes(), (ROOT / 'serenity.html').read_bytes())

    def test_assets_only_serenity(self):
        self.assertEqual({p.name for p in (self.out / 'assets').iterdir()}, {'serenity'})

    def test_every_asset_shipped_and_no_ds_store(self):
        expected = {p.relative_to(SRC) for p in SRC.rglob('*') if p.is_file() and p.name != '.DS_Store'}
        built = {p.relative_to(self.out / 'assets' / 'serenity') for p in (self.out / 'assets' / 'serenity').rglob('*') if p.is_file()}
        self.assertEqual(built, expected)


if __name__ == '__main__':
    unittest.main()
