include .env

NAME = DefendSOC

all: up

# 1. Full Production Stack (Single-Command 42 Mandate)
up: wazuh-certs
	@echo "📁 Ensuring persistent data directories exist..."
	mkdir -p $(HOME)/Desktop/Data/nest
	mkdir -p $(HOME)/Desktop/Data/fastapi
	@echo "🚀 Booting up the DefendSOC environment..."
	docker compose up --build -d 

# Generate Wazuh TLS certs once (indexer <-> manager/filebeat)
wazuh-certs:
	@if [ ! -f apps/wazuh-indexer/certs/root-ca.pem ]; then \
		echo "🔐 Generating Wazuh certificates..."; \
		docker compose --profile setup run --rm wazuh-certs-generator && \
		sudo chown -R 1000:1000 apps/wazuh-indexer/certs && chmod 644 apps/wazuh-indexer/certs/*; \
	fi

# 2. Hybrid Dev Mode (Only Postgres in Docker, run NestJS & Vite on Host)
up-database:
	@echo "📁 Ensuring persistent data directories exist..."
	mkdir -p $(HOME)/Desktop/Data/nest
	mkdir -p $(HOME)/Desktop/Data/fastapi
	@echo "🐘 Booting up PostgreSQL database for local dev..."
	HOME=${HOME} docker compose up --build -d database-nest
# database-fastapi

show-nestDB-logs:
	docker compose logs -f database-nest

show-fastDB-logs:
	docker compose logs -f database-fastapi

exec-nestDB-cli:
	docker compose exec database-nest sh -c 'psql -U $(UPG_1) -d $(PG1_DB)'

exec-fastDB-cli:
	docker compose exec database-fastapi sh -c 'psql -U $(UPG_2) -d $(PG2_DB)'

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
	@echo "🔥 Total reset: Removing containers, volumes, images and data..."
	docker compose down -v --rmi all --remove-orphans
	docker system prune -f --volumes
	docker run --rm -v "$(HOME)/Desktop:/host" alpine sh -c 'rm -rf /host/Data'
# 	rm -rf $(HOME)/Desktop/Data

clean-repo:
	@echo "🧹 Cleaning up node_modules and dist folders..."
	find . -name "node_modules" -type d -prune -exec rm -rf '{}' +
	find . -name "dist" -type d -prune -exec rm -rf '{}' +

re: fclean up

.PHONY: wazuh-certs all up up-database show-database-logs exec-database logs down clean fclean clean-repo re
