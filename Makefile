NAME = DefendSOC

all: up

# 1. Environment Setup Commands
up:
	@echo "📁 Ensuring persistent data directory exists..."
	mkdir -p $(HOME)/Desktop/Data
	@echo "🚀 Booting up the DefendSOC environment..."
	HOME=${HOME} docker compose up --build -d

# 2. Database Management Commands
up-Database:
	@echo "📁 Ensuring persistent data directory exists..."
	mkdir -p $(HOME)/Desktop/Data
	@echo "🚀 Booting up the PostgreSQL database..."
	HOME=${HOME} docker compose up -d database

show-Database-logs:
	@echo "📜 Displaying PostgreSQL database logs..."
	docker compose logs -f database

exec-Database:
	@echo "💻 Executing commands inside the PostgreSQL container..."
	docker exec -it defendsoc-db psql -U defendsoc -d defendsoc_db
# 3. Backend Management Commands
up-Backend:
	@echo "🚀 Booting up the backend service..."
	docker compose up -d backend

show-Backend-logs:
	@echo "📜 Displaying backend service logs..."
	docker compose logs -f backend

# exec-Backend:
# 	@echo "💻 Executing commands inside the backend container..."
# 	docker exec -it backend sh

# 4. Frontend Management Commands
up-Frontend:
	@echo "🚀 Booting up the frontend service..."
	docker compose up -d frontend

show-Frontend-logs:
	@echo "📜 Displaying frontend service logs..."
	docker compose logs -f frontend

# exec-Frontend:
# 	@echo "💻 Executing commands inside the frontend container..."
# 	docker exec -it frontend sh

down:
	@echo "🛑 Stopping containers..."
	docker compose down

# 2. Database Sync & Seeding (For your team and evaluators)
clean:
	@echo "🧹 Removing containers and networks..."
	docker compose down --remove-orphans

# 4. The "Nuke It" Command (Critical for testing fresh installations)
fclean:
	@echo "🔥 Total reset: Removing containers, volumes, and images..."
	docker compose down -v --rmi all --remove-orphans
	@echo "🧹 Pruning unused Docker resources..."
	docker system prune -f --volumes
	@echo "🧹 Removing persistent Data folder (without sudo)..."
	docker run --rm -v $(HOME)/Desktop:/desktop alpine sh -c "rm -rf /desktop/Data"

clean-repo:
	@echo "🧹 Cleaning up pnpm cache and nested node_modules..."
	find . -name "node_modules" -type d -prune -exec rm -rf '{}' +
	find . -name "dist" -type d -prune -exec rm -rf '{}' +
#rm -f pnpm-lock.yaml (tkone nafse version pour tous les packagees)





