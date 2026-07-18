#!/bin/sh
set -e

echo "Running database seed..."
node src/seed.js

echo "Starting application..."
exec node --watch src/index.js
