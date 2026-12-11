#!/usr/bin/env bash
# End-to-end smoke test against a running API: ./scripts/smoke.sh http://127.0.0.1:8000
set -euo pipefail
B=${1:-http://127.0.0.1:8000}
EMAIL="smoke$RANDOM@example.com"
T=$(curl -sf -XPOST $B/api/auth/register -H 'content-type: application/json' -d "{\"email\":\"$EMAIL\",\"password\":\"secret12\",\"display_name\":\"Sam\"}" | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")
H="authorization: Bearer $T"
curl -sf -XPUT $B/api/profile -H "$H" -H 'content-type: application/json' -d '{"experience_level":"beginner","goals":["stress"],"liked_techniques":["breath"],"onboarded":true}' >/dev/null
printf 'Journal: long day, tight shoulders, I keep replaying a meeting.' > /tmp/smoke.txt
A=$(curl -sf -XPOST $B/api/uploads -H "$H" -F "file=@/tmp/smoke.txt;type=text/plain" | python3 -c "import sys,json;print(json.load(sys.stdin)['id'])")
ID=$(curl -sf -XPOST $B/api/meditations -H "$H" -H 'content-type: application/json' -d "{\"text\":\"Work stress makes me anxious\",\"asset_ids\":[$A],\"length_min\":5}" | python3 -c "import sys,json;print(json.load(sys.stdin)['id'])")
for i in $(seq 1 ${POLLS:-60}); do   # POLLS=300 for slow local models
  S=$(curl -sf $B/api/meditations/$ID -H "$H" | python3 -c "import sys,json;print(json.load(sys.stdin)['status'])")
  [[ $S == ready || $S == failed ]] && break; sleep 2
done
curl -sf $B/api/meditations/$ID -H "$H" | python3 -c "import sys,json;d=json.load(sys.stdin);print('status:',d['status'],'|',d['title'],'|',d['duration_sec'],'s |',len(d['script']),'lines | source',d['source'],'| narration',d['narration'], d['error'])"
curl -sf -XPOST $B/api/sessions -H "$H" -H 'content-type: application/json' -d "{\"meditation_id\":$ID,\"mood_before\":2,\"mood_after\":4,\"listened_sec\":300}" >/dev/null
echo "insights: $(curl -sf $B/api/insights -H "$H")"
