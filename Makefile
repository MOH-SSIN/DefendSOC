NAME = DefendSOC

all: up

# 1. Full Production Stack (Single-Command 42 Mandate)
up:
	@echo "📁 Ensuring persistent data directory exists..."
	mkdir -p ${HOME}/Desktop/Data
	@echo "🚀 Booting up the full DefendSOC stack (HTTPS on port 443)..."
	HOME=${HOME} docker compose up --build -d

# 2. Hybrid Dev Mode (Only Postgres in Docker, run NestJS & Vite on Host)
up-database:
	@echo "📁 Ensuring persistent data directory exists..."
	mkdir -p ${HOME}/Desktop/Data
	@echo "🐘 Booting up PostgreSQL database for local dev..."
	HOME=${HOME} docker compose up -d database

show-database-logs:
	docker compose logs -f database

exec-database:
	docker exec -it defendsoc-db psql -U defendsoc -d defendsoc_db

# 3. Service Logs
logs:
	docker compose logs -f

down:
	@echo "🛑 Stopping containers..."
	docker compose down

clean:
	@echo "🧹 Removing containers and networks..."
	docker compose down --remove-orphans

fclean:
	@echo "🔥 Total reset: Removing containers, volumes, and images..."
	docker compose down -v --rmi all --remove-orphans
	docker system prune -f --volumes
	docker run --rm -v $(HOME)/Desktop/Data:/data alpine sh -c "rm -rf /data/*"

clean-repo:
	@echo "🧹 Cleaning up node_modules and dist folders..."
	find . -name "node_modules" -type d -prune -exec rm -rf '{}' +
	find . -name "dist" -type d -prune -exec rm -rf '{}' +

re: fclean up

.PHONY: all up up-database show-database-logs exec-database logs down clean fclean clean-repo re