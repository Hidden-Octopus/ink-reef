#!/bin/sh
# One-time setup on the Mac. Makes two random secrets; nobody types or sees them.
# The keeper key is kept at ~/.reef-door/door-key (only this user can read it).
set -eu
cd "$(dirname "$0")"
mkdir -p ~/.reef-door && chmod 700 ~/.reef-door
[ -f ~/.reef-door/door-key ] || (umask 077; openssl rand -hex 32 > ~/.reef-door/door-key)
npx wrangler secret put KEEPER_KEY < ~/.reef-door/door-key
openssl rand -hex 32 | npx wrangler secret put SALT
echo "Secrets set. Keeper key is in ~/.reef-door/door-key"
