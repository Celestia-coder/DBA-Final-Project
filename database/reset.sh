#!/usr/bin/env bash
# Rebuilds the brewlevard database from scratch (drops it first).
# Usage: ./reset.sh [mysql user] [host] [port]     (it asks for the password)
set -e
cd "$(dirname "$0")"
USER_NAME="${1:-root}"; HOST="${2:-127.0.0.1}"; PORT="${3:-3306}"
echo "This DROPS and recreates the brewlevard database on $HOST:$PORT."
read -r -p "Continue? (y/N) " ans
[ "$ans" = "y" ] || { echo "Cancelled."; exit 1; }
read -r -s -p "MySQL password for $USER_NAME: " PW; echo
export MYSQL_PWD="$PW"
for f in 01_schema.sql 02_data.sql 03_views.sql 04_procedures.sql; do
  echo "Running $f ..."
  mysql -h "$HOST" -P "$PORT" -u "$USER_NAME" < "$f"
done
echo "Done. (05_demo_script.sql is the demo; run it in Workbench.)"
