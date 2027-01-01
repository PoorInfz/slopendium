#!/bin/sh
# start: applies the migrations and starts the site.
# seed, migrate, make-admin, reset-link: run that task and exit.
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
