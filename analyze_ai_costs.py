#!/usr/bin/env python3
"""
analyze_ai_costs.py

Parses your backend log output for the "Tokens - input:... cache_write:...
cache_read:... output:... model:..." lines that ai_service.py already emits,
and computes real cost using current Anthropic pricing.

USAGE:
    python3 analyze_ai_costs.py /path/to/your/logfile.log

    # or pipe logs directly, e.g. from journalctl / docker logs:
    docker logs your_backend_container 2>&1 | python3 analyze_ai_costs.py -

    # or from your systemd/uvicorn log file:
    python3 analyze_ai_costs.py /var/log/whatsapp-saas/backend.log

NOTES:
- This only sums usage across ALL calls found in the log — it does not
  separate cost per business, because ai_service.py's log line doesn't
  currently include business_id. See the note at the bottom of this file
  for a one-line change to ai_service.py that would let you filter by
  business_id later.
- Pricing below reflects Anthropic's Sonnet-class and Haiku-class rates
  as of mid-2026. Update PRICING below if Anthropic changes pricing —
  check https://docs.claude.com for current rates.
"""

import re
import sys
from collections import defaultdict

# ── Pricing table (USD per MILLION tokens) ──────────────────────────────────
# input   = fresh (non-cached) input tokens
# output  = generated output tokens
# cache_write = tokens written to cache this call (ephemeral, 5-min TTL)
# cache_read  = tokens read FROM cache this call (the discount you're after)
PRICING = {
    "sonnet": {"input": 3.00, "output": 15.00, "cache_write": 3.75, "cache_read": 0.30},
    "haiku":  {"input": 1.00, "output": 5.00,  "cache_write": 1.25, "cache_read": 0.10},
    # fallback if model string doesn't match either — assume sonnet-tier
    "default": {"input": 3.00, "output": 15.00, "cache_write": 3.75, "cache_read": 0.30},
}

USD_TO_IDR = 18080  # update this if you want a more current rate

LOG_PATTERN = re.compile(
    r"Tokens - input:(\d+) "
    r"cache_write:(\d+) "
    r"cache_read:(\d+) "
    r"output:(\d+) "
    r"model:(\S+)"
)


def pricing_for_model(model: str) -> dict:
    m = model.lower()
    if "haiku" in m:
        return PRICING["haiku"]
    if "sonnet" in m:
        return PRICING["sonnet"]
    return PRICING["default"]


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 analyze_ai_costs.py <logfile_or_->")
        sys.exit(1)

    source = sys.argv[1]
    lines = sys.stdin if source == "-" else open(source, "r", errors="ignore")

    calls = []
    for line in lines:
        match = LOG_PATTERN.search(line)
        if match:
            input_tok, cache_write, cache_read, output_tok, model = match.groups()
            calls.append({
                "input": int(input_tok),
                "cache_write": int(cache_write),
                "cache_read": int(cache_read),
                "output": int(output_tok),
                "model": model,
            })

    if source != "-":
        lines.close()

    if not calls:
        print("No matching 'Tokens - input:...' log lines found.")
        print("Check the log file path, or that this log actually contains ai_service.py output.")
        sys.exit(0)

    per_model_totals = defaultdict(lambda: {"input": 0, "cache_write": 0, "cache_read": 0, "output": 0, "count": 0})
    grand_total_usd = 0.0

    for call in calls:
        model = call["model"]
        t = per_model_totals[model]
        t["input"] += call["input"]
        t["cache_write"] += call["cache_write"]
        t["cache_read"] += call["cache_read"]
        t["output"] += call["output"]
        t["count"] += 1

    print(f"\n{'='*60}")
    print(f"AI COST REPORT — {len(calls)} total Claude calls found in log")
    print(f"{'='*60}\n")

    for model, t in per_model_totals.items():
        rates = pricing_for_model(model)
        cost_usd = (
            (t["input"] / 1_000_000) * rates["input"]
            + (t["output"] / 1_000_000) * rates["output"]
            + (t["cache_write"] / 1_000_000) * rates["cache_write"]
            + (t["cache_read"] / 1_000_000) * rates["cache_read"]
        )
        cost_idr = cost_usd * USD_TO_IDR
        grand_total_usd += cost_usd

        cache_hit_pct = 0.0
        readable_total = t["input"] + t["cache_read"]
        if readable_total > 0:
            cache_hit_pct = 100 * t["cache_read"] / readable_total

        print(f"Model: {model}")
        print(f"  Calls:              {t['count']}")
        print(f"  Fresh input tokens: {t['input']:,}")
        print(f"  Cache write tokens: {t['cache_write']:,}")
        print(f"  Cache read tokens:  {t['cache_read']:,}  (cache hit rate: {cache_hit_pct:.1f}%)")
        print(f"  Output tokens:      {t['output']:,}")
        print(f"  Cost:               ${cost_usd:.4f} USD  (≈ Rp {cost_idr:,.0f})")
        print(f"  Avg cost/call:      ${cost_usd/t['count']:.4f} USD  (≈ Rp {cost_idr/t['count']:,.0f})")
        print()

    print(f"{'-'*60}")
    print(f"GRAND TOTAL: ${grand_total_usd:.4f} USD  (≈ Rp {grand_total_usd * USD_TO_IDR:,.0f})")
    print(f"Across {len(calls)} calls → avg Rp {grand_total_usd * USD_TO_IDR / len(calls):,.0f} per call")
    print(f"{'-'*60}\n")

    print("INTERPRETING cache hit rate:")
    print("  - 0%  on the FIRST message of a conversation is normal (nothing cached yet).")
    print("  - After message 2+ within ~5 minutes, cache_read should be > 0.")
    print("  - If cache hit rate stays near 0% across many calls, the block-ordering")
    print("    fix in ai_service.py may not have applied to that business type yet.")


if __name__ == "__main__":
    main()