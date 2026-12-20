#!/bin/bash
# Let Ink grow one small step, if Ink has earned it (the rule is in src/growth.mjs, the looks in model/looks.json).
#   model/grow.sh                    counts from live/out.json, reef/library.json and reef/visitors.json
#   model/grow.sh 80 25 1            things built, books, guests given by hand
#   DRY=1 model/grow.sh ...          only say what would happen
# It backs up ink.glb, ink.blend and looks.json, moves "now" one step (0.1 of a stage), writes "since" when a whole stage is reached,
# and rebuilds the body with Blender. Then run ./build.sh and LOOK at Ink before copying reef/ink.glb anywhere. Growth only goes up.
cd "$(dirname "$0")/.."; set -e
B=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
G=$(node src/growth-cli.mjs "$@"); echo "$G"
NEW=$(python3 - "$G" <<'PY'
import json, sys
g = json.loads(sys.argv[1]); step = json.load(open('model/looks.json'))['grow'].get('step', .1)
print(round(min(g['earned'], g['look'] + step), 1) if g['ready'] else '')
PY
)
if [ -z "$NEW" ]; then echo "Nothing to do: Ink has not earned a step yet."; exit 0; fi
echo "Ink grows from look $(python3 -c "import json;print(json.load(open('model/looks.json'))['now'])") to $NEW"
if [ -n "$DRY" ]; then echo "(dry run, nothing changed)"; exit 0; fi
KEEP=model/before-grow-$(date +%Y-%m-%d)-to-$NEW; mkdir -p "$KEEP"; cp -p model/ink.glb model/looks.json "$KEEP/"; [ -e model/ink.blend ] && cp -p model/ink.blend "$KEEP/"
python3 - "$NEW" <<'PY'
import json, re, sys, datetime
new = float(sys.argv[1]); p = 'model/looks.json'; s = open(p).read(); L = json.loads(s)
s, n = re.subn(r'^ "now": [0-9.]+,', ' "now": %s,' % (int(new) if new == int(new) else new), s, count=1, flags=re.M); assert n == 1, 'no "now" line'
if new == int(new):
    name = L['stages'][int(new)]['name']; s, n = re.subn(r'("name": %s,\n\s+"since": )null' % re.escape(json.dumps(name)), r'\g<1>"%s"' % datetime.date.today().isoformat(), s, count=1); assert n == 1, 'no "since" line for ' + name
json.loads(s); open(p, 'w').write(s)
PY
if ! "$B" -b --factory-startup --python-exit-code 1 -P model/ink_model.py > "$KEEP/blender.log" 2>&1; then cp -p "$KEEP/ink.glb" "$KEEP/looks.json" model/; echo "The rebuild failed, so everything is back as it was. See $KEEP/blender.log"; exit 1; fi
echo "Done. Ink is at look $NEW. The old body is in $KEEP. Now run ./build.sh, look at Ink (nest, library stool and lamp), and only then copy reef/ink.glb to the Ink tab."
