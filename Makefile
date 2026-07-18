.PHONY: all dev test perf-smoke perf-load perf-stress perf-soak clean

all: dev

dev:
	npm run dev

test:
	npm test

# --- Performance Tests (local) ---
perf-smoke:
	k6 run k6/scenarios/smoke-test.js

perf-load:
	k6 run k6/scenarios/load-test.js

perf-stress:
	k6 run k6/scenarios/stress-test.js

perf-soak:
	k6 run k6/scenarios/soak-test.js

# --- Performance Tests (Docker) ---
docker-perf-smoke:
	docker compose -f docker-compose.dev.yml --profile perf run --rm k6 run /scripts/scenarios/smoke-test.js

docker-perf-load:
	docker compose -f docker-compose.dev.yml --profile perf run --rm k6 run /scripts/scenarios/load-test.js

docker-perf-stress:
	docker compose -f docker-compose.dev.yml --profile perf run --rm k6 run /scripts/scenarios/stress-test.js

docker-perf-soak:
	docker compose -f docker-compose.dev.yml --profile perf run --rm k6 run /scripts/scenarios/soak-test.js

# --- Docker ---
docker-up:
	docker compose -f docker-compose.dev.yml up -d --wait

docker-down:
	docker compose -f docker-compose.dev.yml down

# --- Cleanup ---
clean:
	rm -f data/ecommerce*.db*
	rm -f *.log
