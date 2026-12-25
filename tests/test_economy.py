"""US Treasury yields passed on by the server (D-126). No network."""
import pytest
from fastapi.testclient import TestClient

from tradinglab.api.app import create_app
from tradinglab.api.economy_routes import CACHE_SECONDS, FIRST_REAL_YEAR, REAL_URL, NoSuchYear, TreasuryYields
from tradinglab.data.errors import ProviderError

NOW = 1_797_422_400.0  # 2026-12-16
CSV = 'Date,"2 Yr","10 Yr"\n12/15/2026,4.67,4.84\n'


def test_passes_the_file_on_and_asks_once():
    asked, now = [], [NOW]
    source = TreasuryYields(lambda url: asked.append(url) or CSV, lambda: now[0])
    assert source.year(2026) == CSV == source.year(2026)
    assert len(asked) == 1 and "/2026/all?" in asked[0] and "field_tdr_date_value=2026" in asked[0]
    now[0] += CACHE_SECONDS + 1
    source.year(2026)
    assert len(asked) == 2


def test_refuses_other_years_and_other_answers():
    source = TreasuryYields(lambda url: "<html>busy</html>", lambda: NOW)
    for year in (1989, 2027):
        with pytest.raises(NoSuchYear):
            source.year(year)
    with pytest.raises(ProviderError):
        source.year(2026)


def test_route():
    app = create_app(service=object.__new__(_Service))
    app.state.treasury = TreasuryYields(lambda url: CSV, lambda: NOW)
    client = TestClient(app)
    got = client.get("/feeds/treasury/2026.csv")
    assert got.status_code == 200 and got.text == CSV and got.headers["content-type"].startswith("text/csv")
    assert client.get("/feeds/treasury/1800.csv").status_code == 404
    assert client.get("/feeds/treasury/abc.csv").status_code == 422


def test_real_yields_have_their_own_file_and_first_year():
    asked = []
    app = create_app(service=object.__new__(_Service))
    app.state.treasury_real = TreasuryYields(lambda url: asked.append(url) or CSV, lambda: NOW, REAL_URL, FIRST_REAL_YEAR)
    client = TestClient(app)
    assert client.get("/feeds/treasury-real/2026.csv").text == CSV
    assert "type=daily_treasury_real_yield_curve" in asked[0] and "/2026/all?" in asked[0]
    assert client.get("/feeds/treasury-real/2002.csv").status_code == 404 and len(asked) == 1


class _Service:
    clock = staticmethod(lambda: None)
