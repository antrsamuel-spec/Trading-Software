"""The empty build asks a data source for nothing until it is connected (D-195): every outside address has a source."""
import re
from pathlib import Path

from tradinglab.legal import SECURITY_HEADERS

LIST = Path(__file__).resolve().parents[1] / "frontend" / "src" / "connections.ts"


def test_every_address_the_site_may_contact_belongs_to_exactly_one_source():
    policy = SECURITY_HEADERS["content-security-policy"]
    rule = policy[policy.index("connect-src"):policy.index("worker-src")]
    hosts = {h for h in re.findall(r"(?:https|wss)://([a-z0-9.-]+)", rule) if not h.endswith("supabase.co")}
    assert len(hosts) > 20
    listed = [h for block in re.findall(r"hosts: \[([^\]]*)\]", LIST.read_text(encoding="utf-8")) for h in re.findall(r'"([^"]+)"', block)]
    assert sorted(hosts) == sorted(listed)
