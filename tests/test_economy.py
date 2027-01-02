"""US Treasury yields and the energy agency's week passed on by the server (D-126, D-144). No network."""
import json
import shutil
import subprocess
from pathlib import Path

import urllib.error
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from tradinglab.api.app import create_app
from tradinglab.api.economy_routes import CACHE_SECONDS, FIRST_REAL_YEAR, REAL_URL, EnergyWeek, NoSuchYear, TreasuryYields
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



OIL = ("Release_Date,Date,Description,Sourcekey,Frequency,Value,Units,Suppression_Flag\n"
       '2026-12-23,2026-12-18,"Weekly U.S. Ending Stocks, excluding SPR",WCESTUS1,Weekly,423309.0,thousand barrels,\n'
       "2026-12-23,2026-12-18,Weekly U.S. Ending Stocks excluding SPR,WCESTUS1,4-Week,423135.0,thousand barrels,\n"
       "2026-12-23,2026-12-18,Weekly Percent Utilization,WPULEUS3,Weekly,98.2,percent,\n")
GAS = ('{"series":[{"name":"east region","data":[["2026-12-18",1]]},'
       '{"name":"total lower 48 states","data":[["2026-12-18",3655],["2026-12-11",3756],["2025-12-18",3437]]}]}')
WEEK = {"oil": {"week": "2026-12-18", "released": "2026-12-23", "values": {"WCESTUS1": 423309.0, "WPULEUS3": 98.2}},
        "gas": {"weeks": {"2026-12-18": 3655.0, "2026-12-11": 3756.0}}}


def test_energy_week_is_read_from_both_files_and_kept():
    asked = []
    app = create_app(service=object.__new__(_Service))
    app.state.energy = EnergyWeek(lambda url: asked.append(url) or (OIL if url.endswith(".csv") else GAS), lambda: NOW)
    client = TestClient(app)
    assert client.get("/feeds/energy.json").json() == WEEK == client.get("/feeds/energy.json").json()
    assert len(asked) == 2


def test_energy_week_answers_with_one_file_and_refuses_none():
    def only_gas(url):
        if url.endswith(".csv"):
            raise ProviderError("closed")
        return GAS

    assert EnergyWeek(only_gas, lambda: NOW).now() == {"oil": None, "gas": WEEK["gas"]}
    with pytest.raises(ProviderError):
        EnergyWeek(lambda url: "<html>restricted</html>", lambda: NOW).now()


@pytest.mark.skipif(shutil.which("node") is None, reason="the website's version runs in Node")
def test_the_website_reads_the_same_numbers():
    module = (Path(__file__).resolve().parent.parent / "frontend" / "api" / "energy.js").as_uri()
    code = ("let t = ''; process.stdin.on('data', (d) => (t += d)).on('end', async () => { const m = await import(process.argv[1]), i = JSON.parse(t);"
            " console.log(JSON.stringify({ oil: m.readOil(i.oil), gas: m.readGas(JSON.parse(i.gas)), none: m.readOil('') })); });")
    run = subprocess.run(["node", "--input-type=module", "-e", code, module], input=json.dumps({"oil": OIL, "gas": GAS}), capture_output=True, text=True, timeout=30, check=True)
    assert json.loads(run.stdout) == {**WEEK, "none": None}


class _Service:
    clock = staticmethod(lambda: None)


def test_a_new_year_without_its_file_is_no_such_year():
    """Until the first trading day of January the Treasury sends a web page for the new year."""
    new_year = datetime(2027, 1, 2, tzinfo=timezone.utc).timestamp()
    source = TreasuryYields(lambda url: "<!doctype html>", lambda: new_year)
    with pytest.raises(NoSuchYear):
        source.year(2027)
    with pytest.raises(ProviderError):
        source.year(2026)


def test_a_not_found_for_the_new_year_is_no_such_year_too():
    """It also answers "not found"; any other failure stays a failure."""
    new_year = datetime(2027, 1, 2, tzinfo=timezone.utc).timestamp()

    def failing(code):
        def get(url):
            raise ProviderError("no") from urllib.error.HTTPError(url, code, "x", None, None)
        return get

    with pytest.raises(NoSuchYear):
        TreasuryYields(failing(404), lambda: new_year).year(2027)
    with pytest.raises(ProviderError):
        TreasuryYields(failing(500), lambda: new_year).year(2027)
    with pytest.raises(ProviderError):
        TreasuryYields(failing(404), lambda: new_year).year(2026)
