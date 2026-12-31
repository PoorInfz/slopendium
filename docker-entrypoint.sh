#!/bin/sh
# start: aplica las migraciones y arranca la web.
# seed, migrate, make-admin, reset-link: ejecutan esa tarea y terminan.
set -e

command="$1"
[ "$#" -gt 0 ] && shift

case "$command" in
  start)
    node dist-scripts/migrate.cjs
    exec node server.js
    ;;
  migrate | seed | make-admin | reset-link)
    exec node "dist-scripts/$command.cjs" "$@"
    ;;
  *)
    exec "$command" "$@"
    ;;
esac
