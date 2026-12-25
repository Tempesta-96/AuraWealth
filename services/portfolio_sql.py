"""Read-only parameterized SQL demonstration over a separate simulated SQLite DB."""
from pathlib import Path
import sqlite3
from contextlib import closing
from services.portfolio_service import DEMO_PORTFOLIOS

SQL_PATH = Path(__file__).resolve().parents[1]/'sql'/'portfolio_snapshot.sql'


def seed_demo_database(path):
    path = Path(path)
    path.parent.mkdir(parents=True,exist_ok=True)
    with closing(sqlite3.connect(path)) as conn, conn:
        conn.execute('CREATE TABLE IF NOT EXISTS demo_holdings (username TEXT NOT NULL,symbol TEXT NOT NULL,asset_class TEXT NOT NULL,units REAL NOT NULL,price REAL NOT NULL,PRIMARY KEY(username,symbol))')
        for user, account in DEMO_PORTFOLIOS.items():
            conn.executemany('INSERT OR IGNORE INTO demo_holdings VALUES (?,?,?,?,?)',[(user,h['symbol'],h['asset_class'],h['units'],h['price']) for h in account['holdings']])


def read_holdings(path, username):
    if username not in DEMO_PORTFOLIOS: raise ValueError('Unknown demo account.')
    # Read-only URI prevents mutations even if the SQL path is accidentally changed.
    with closing(sqlite3.connect(Path(path).resolve().as_uri()+'?mode=ro',uri=True)) as conn:
        conn.row_factory = sqlite3.Row
        return [dict(row) for row in conn.execute(SQL_PATH.read_text(encoding='utf-8'),{'username':username})]
