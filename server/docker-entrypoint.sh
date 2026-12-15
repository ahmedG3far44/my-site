#!/bin/sh
set -e

# Run `npm run seed` before booting the Express server.
# The seed script checks MongoDB's `seed_states` collection and only inserts
# initial portfolio data the first time (unless `--force` is passed manually).
if [ "$1" = "node" ] && [ "${AUTO_SEED:-true}" = "true" ]; then
  echo "[entrypoint] Checking initial portfolio seed (npm run seed)..."
  npm run seed
fi

export SKIP_BOOT_SEED=true
exec "$@"
