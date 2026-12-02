"""Recover exact historical observations from tracked audit snapshots."""
import json
import subprocess
from update_tcgplayer_markets import ROOT, HISTORY, append_market_history

path = "shared/tcgplayer-market-audit.json"
def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True)

def main():
    commits = git("log", "--format=%H", "--", path).splitlines()
    count = 0
    for commit in commits:
        try:
            audit = json.loads(git("show", f"{commit}:{path}"))
        except (subprocess.CalledProcessError, ValueError):
            continue
        date = audit.get("asOf")
        if not date or not audit.get("upstreamUpdated"):
            continue
        output = {}
        for row in audit.get("matched", []):
            if not row.get("id") or not row.get("productId") or not isinstance(row.get("market"), (int, float)) or row["market"] <= 0:
                continue
            if row.get("method") not in ("exact-TCGplayer-product-ID", "exact-full-product-title"):
                continue
            output[row["id"]] = {"reportedAt": date, "amount": row["market"], "tcgplayerProductId": str(row["productId"]), "matchMethod": row["method"], "upstreamBuild": audit["upstreamUpdated"]}
        count += append_market_history(output)
    if not HISTORY.exists():
        raise RuntimeError("No historical observations found")
    print(f"Recovered {count} historical observations")

if __name__ == "__main__":
    main()
