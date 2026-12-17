#!/usr/bin/env bash
# ติดตั้ง plugin (สกิล) ทุกตัวที่ประกาศไว้ใน .claude/settings.json
# เครื่อง cloud ไม่ติดตั้ง plugin ให้อัตโนมัติ จึงต้องรันสคริปต์นี้ตอนเริ่มเซสชัน
# ใช้: bash scripts/install_plugins.sh   (รันจากโฟลเดอร์ repo)
set -u
cd "$(dirname "$0")/.."
command -v claude >/dev/null || { echo "claude CLI not found, skip"; exit 0; }

python3 - <<'PY' > /tmp/ohm_plugins.txt
import json
d = json.load(open(".claude/settings.json"))
for name, v in d.get("extraKnownMarketplaces", {}).items():
    print("M", v["source"]["repo"])
for p, on in d.get("enabledPlugins", {}).items():
    if on:
        print("P", p)
PY

ok=0; fail=0
while read -r kind val; do
  if [ "$kind" = M ]; then
    claude plugin marketplace add "$val" --scope project >/dev/null 2>&1 || echo "✗ marketplace $val"
  else
    if claude plugin install "$val" --scope project >/dev/null 2>&1; then ok=$((ok+1)); else fail=$((fail+1)); echo "✗ plugin $val"; fi
  fi
done < /tmp/ohm_plugins.txt
rm -f /tmp/ohm_plugins.txt
echo "plugins installed: $ok, failed: $fail"
