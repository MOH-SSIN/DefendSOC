#!/usr/bin/env bash
set -euo pipefail

# ─────────────────────────────────────────────────────────────────────
# DefendSOC — Full Installation Script
# Installs all system dependencies, configures the .env file,
# installs project packages, runs database migrations, and optionally
# boots the full Docker stack.
#
# Usage:
#   chmod +x install.sh
#   ./install.sh            # interactive full setup
#   ./install.sh --docker   # skip host deps, just build Docker stack
#   ./install.sh --deps     # only install system dependencies
# ─────────────────────────────────────────────────────────────────────

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; BOLD='\033[1m'; NC='\033[0m'

info()  { echo -e "${CYAN}[INFO]${NC}  $1"; }
ok()    { echo -e "${GREEN}[OK]${NC}    $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC}  $1"; }
err()   { echo -e "${RED}[ERROR]${NC} $1"; }
header(){ echo -e "\n${BOLD}═══════════════════════════════════════════════════${NC}"; echo -e "${BOLD}  $1${NC}"; echo -e "${BOLD}═══════════════════════════════════════════════════${NC}\n"; }

MODE="${1:-full}"
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

REQUIRED_NODE="22"
REQUIRED_PNPM="12"
REQUIRED_PYTHON="3.12"
REQUIRED_DOCKER="24"

# ─────────────────────────────────────────────────────────────────────
# OS Detection
# ─────────────────────────────────────────────────────────────────────
detect_os() {
    case "$(uname -s)" in
        Darwin*) OS="macos" ;;
        Linux*)  OS="linux" ;;
        *)       err "Unsupported OS: $(uname -s)"; exit 1 ;;
    esac
    info "Detected OS: $OS"
}

# ─────────────────────────────────────────────────────────────────────
# Helper: check if a command exists
# ─────────────────────────────────────────────────────────────────────
has() { command -v "$1" &>/dev/null; }

# ─────────────────────────────────────────────────────────────────────
# 1. System Package Manager
# ─────────────────────────────────────────────────────────────────────
install_package_manager() {
    if [[ "$OS" == "macos" ]]; then
        if ! has brew; then
            info "Installing Homebrew..."
            /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
            ok "Homebrew installed"
        else
            ok "Homebrew already installed"
        fi
    elif [[ "$OS" == "linux" ]]; then
        if has apt-get; then
            PKG_MGR="apt-get"
            info "Updating apt package list..."
            sudo apt-get update -qq
        elif has dnf; then
            PKG_MGR="dnf"
        elif has pacman; then
            PKG_MGR="pacman"
        else
            err "No supported package manager found (apt/dnf/pacman)"
            exit 1
        fi
        ok "Package manager: $PKG_MGR"
    fi
}

# ─────────────────────────────────────────────────────────────────────
# 2. Git
# ─────────────────────────────────────────────────────────────────────
install_git() {
    if has git; then
        ok "Git $(git --version | awk '{print $3}') already installed"
        return
    fi
    info "Installing Git..."
    if [[ "$OS" == "macos" ]]; then
        brew install git
    else
        sudo $PKG_MGR install -y git
    fi
    ok "Git installed"
}

# ─────────────────────────────────────────────────────────────────────
# 3. Node.js (v22 LTS)
# ─────────────────────────────────────────────────────────────────────
install_node() {
    if has node; then
        NODE_VER="$(node -v | sed 's/v//' | cut -d. -f1)"
        if [[ "$NODE_VER" -ge "$REQUIRED_NODE" ]]; then
            ok "Node.js $(node -v) already installed"
            return
        else
            warn "Node.js v$NODE_VER found, but v$REQUIRED_NODE+ is required"
        fi
    fi
    info "Installing Node.js v${REQUIRED_NODE}..."
    if [[ "$OS" == "macos" ]]; then
        brew install node@${REQUIRED_NODE}
    else
        curl -fsSL https://deb.nodesource.com/setup_${REQUIRED_NODE}.x | sudo -E bash -
        sudo $PKG_MGR install -y nodejs
    fi
    ok "Node.js $(node -v) installed"
}

# ─────────────────────────────────────────────────────────────────────
# 4. pnpm (v12)
# ─────────────────────────────────────────────────────────────────────
install_pnpm() {
    if has pnpm; then
        PNPM_VER="$(pnpm -v | cut -d. -f1)"
        if [[ "$PNPM_VER" -ge "$REQUIRED_PNPM" ]]; then
            ok "pnpm $(pnpm -v) already installed"
            return
        else
            warn "pnpm v$PNPM_VER found, but v$REQUIRED_PNPM+ is required. Upgrading..."
        fi
    fi
    info "Installing pnpm..."
    npm install -g pnpm@12.23.0
    ok "pnpm $(pnpm -v) installed"
}

# ─────────────────────────────────────────────────────────────────────
# 5. Python 3.12
# ─────────────────────────────────────────────────────────────────────
install_python() {
    if has python3; then
        PY_VER="$(python3 --version | awk '{print $2}')"
        PY_MAJOR="$(echo "$PY_VER" | cut -d. -f1-2)"
        if [[ "$(echo "$PY_MAJOR >= $REQUIRED_PYTHON" | bc 2>/dev/null || echo 0)" == "1" ]] || \
           [[ "$PY_MAJOR" == "$REQUIRED_PYTHON" ]]; then
            ok "Python $PY_VER already installed"
            return
        else
            warn "Python $PY_VER found, but $REQUIRED_PYTHON+ is required"
        fi
    fi
    info "Installing Python ${REQUIRED_PYTHON}..."
    if [[ "$OS" == "macos" ]]; then
        brew install python@3.12
    else
        sudo $PKG_MGR install -y python3.12 python3.12-venv python3-pip
    fi
    ok "Python $(python3 --version) installed"
}

# ─────────────────────────────────────────────────────────────────────
# 6. Docker & Docker Compose
# ─────────────────────────────────────────────────────────────────────
install_docker() {
    if has docker; then
        DOCKER_VER="$(docker --version | grep -oE '[0-9]+' | head -1)"
        if [[ "$DOCKER_VER" -ge "$REQUIRED_DOCKER" ]]; then
            ok "Docker $(docker --version | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' | head -1) already installed"
        else
            warn "Docker v$DOCKER_VER found, but v$REQUIRED_DOCKER+ is recommended"
        fi
    else
        info "Installing Docker..."
        if [[ "$OS" == "macos" ]]; then
            brew install --cask docker
            warn "Open Docker Desktop manually to complete setup, then re-run this script"
            exit 0
        else
            curl -fsSL https://get.docker.com | sudo sh
            sudo usermod -aG docker "$USER"
            warn "Log out and back in for Docker group to take effect"
        fi
        ok "Docker installed"
    fi

    if ! docker compose version &>/dev/null; then
        err "Docker Compose plugin not found. Install Docker Desktop or the compose plugin."
        exit 1
    fi
    ok "Docker Compose $(docker compose version --short) available"
}

# ─────────────────────────────────────────────────────────────────────
# 7. Make (build tool)
# ─────────────────────────────────────────────────────────────────────
install_make() {
    if has make; then
        ok "Make already installed"
        return
    fi
    info "Installing Make..."
    if [[ "$OS" == "macos" ]]; then
        xcode-select --install 2>/dev/null || true
    else
        sudo $PKG_MGR install -y make
    fi
    ok "Make installed"
}

# ─────────────────────────────────────────────────────────────────────
# 8. OpenSSL (for generating secrets)
# ─────────────────────────────────────────────────────────────────────
install_openssl() {
    if has openssl; then
        ok "OpenSSL $(openssl version | awk '{print $2}') already installed"
        return
    fi
    info "Installing OpenSSL..."
    if [[ "$OS" == "macos" ]]; then
        brew install openssl
    else
        sudo $PKG_MGR install -y openssl
    fi
    ok "OpenSSL installed"
}

# ─────────────────────────────────────────────────────────────────────
# 9. Configure .env
# ─────────────────────────────────────────────────────────────────────
setup_env() {
    if [[ -f .env ]]; then
        ok ".env file already exists (skipping generation)"
        warn "Review it manually and replace any remaining 'change_me' values"
        return
    fi

    info "Generating .env from .env.example with random secrets..."
    cp .env.example .env

    JWT=$(openssl rand -hex 32)
    INTERNAL=$(openssl rand -hex 32)
    TWOFA=$(openssl rand -hex 32)
    PG1_PW=$(openssl rand -hex 24)
    PG2_PW=$(openssl rand -hex 24)

    if [[ "$OS" == "macos" ]]; then
        sed -i '' "s|^JWT_SECRET=change_me.*|JWT_SECRET=$JWT|" .env
        sed -i '' "s|^INTERNAL_WEBHOOK_SECRET=change_me.*|INTERNAL_WEBHOOK_SECRET=$INTERNAL|" .env
        sed -i '' "s|^TWO_FACTOR_ENCRYPTION_KEY=change_me.*|TWO_FACTOR_ENCRYPTION_KEY=$TWOFA|" .env
        sed -i '' "s|^PG1_PASS=change_me|PG1_PASS=$PG1_PW|" .env
        sed -i '' "s|^PG2_PASS=change_me|PG2_PASS=$PG2_PW|" .env
    else
        sed -i "s|^JWT_SECRET=change_me.*|JWT_SECRET=$JWT|" .env
        sed -i "s|^INTERNAL_WEBHOOK_SECRET=change_me.*|INTERNAL_WEBHOOK_SECRET=$INTERNAL|" .env
        sed -i "s|^TWO_FACTOR_ENCRYPTION_KEY=change_me.*|TWO_FACTOR_ENCRYPTION_KEY=$TWOFA|" .env
        sed -i "s|^PG1_PASS=change_me|PG1_PASS=$PG1_PW|" .env
        sed -i "s|^PG2_PASS=change_me|PG2_PASS=$PG2_PW|" .env
    fi

    ok ".env generated with random secrets"
    warn "You still need to configure SMTP and Google OAuth settings manually in .env"
}

# ─────────────────────────────────────────────────────────────────────
# 10. Install project dependencies (pnpm)
# ─────────────────────────────────────────────────────────────────────
install_project_deps() {
    info "Installing Node.js dependencies with pnpm..."
    pnpm install
    ok "Node.js dependencies installed"

    info "Generating Prisma client..."
    pnpm run db:generate
    ok "Prisma client generated"
}

# ─────────────────────────────────────────────────────────────────────
# 11. Create data directories
# ─────────────────────────────────────────────────────────────────────
create_dirs() {
    info "Creating required directories..."
    mkdir -p data/wazuh/input
    ok "Data directories created"
}

# ─────────────────────────────────────────────────────────────────────
# 12. Build & start Docker stack
# ─────────────────────────────────────────────────────────────────────
docker_up() {
    info "Building and starting the Docker stack (this may take a few minutes)..."
    docker compose up --build -d
    ok "All containers are running"

    echo ""
    info "Waiting for databases to be healthy..."
    sleep 5

    info "Running NestJS database migrations..."
    pnpm run db:migrate
    ok "NestJS database migrated"

    info "Running FastAPI database setup..."
    docker compose exec backend-fastapi python -c "from common.db import create_db; create_db()"
    ok "FastAPI database tables created"
}

# ─────────────────────────────────────────────────────────────────────
# Summary
# ─────────────────────────────────────────────────────────────────────
print_summary() {
    header "DefendSOC is ready!"

    echo -e "  ${BOLD}Services:${NC}"
    echo -e "    Frontend (React)     →  ${CYAN}https://localhost:4433${NC}"
    echo -e "    NestJS API           →  ${CYAN}https://localhost:4433/api/v1${NC}"
    echo -e "    FastAPI SIEM API     →  ${CYAN}https://localhost:4433/api/v1/workspace${NC}"
    echo -e "    FastAPI (direct)     →  ${CYAN}http://localhost:8000${NC}"
    echo ""
    echo -e "  ${BOLD}Databases:${NC}"
    echo -e "    PostgreSQL (NestJS)  →  localhost:5432"
    echo -e "    PostgreSQL (FastAPI) →  localhost:5433"
    echo ""
    echo -e "  ${BOLD}Wazuh:${NC}"
    echo -e "    Agent registration   →  localhost:1518 (TCP)"
    echo -e "    Syslog receiver      →  localhost:5514 (UDP)"
    echo ""
    echo -e "  ${BOLD}Useful commands:${NC}"
    echo -e "    make up              →  Start all containers"
    echo -e "    make down            →  Stop all containers"
    echo -e "    make logs            →  Tail all container logs"
    echo -e "    make fclean          →  Full reset (removes volumes and images)"
    echo -e "    pnpm run dev:all     →  Run NestJS + React on host (needs make up-database)"
    echo -e "    make exec-nestDB-cli →  Open psql shell in NestJS database"
    echo -e "    make exec-fastDB-cli →  Open psql shell in FastAPI database"
    echo ""
    echo -e "  ${YELLOW}NOTE:${NC} The TLS certificate is self-signed. Your browser will show a"
    echo -e "  security warning on first visit — accept it to proceed."
    echo ""
    echo -e "  ${YELLOW}NOTE:${NC} Configure SMTP (EMAIL_HOST, EMAIL_USER, EMAIL_APP_PASSWORD)"
    echo -e "  and Google OAuth settings in .env for full functionality."
    echo ""
}

# ═════════════════════════════════════════════════════════════════════
# MAIN
# ═════════════════════════════════════════════════════════════════════
header "DefendSOC Installation"
detect_os

case "$MODE" in
    --deps)
        header "1/3 — System Dependencies"
        install_package_manager
        install_git
        install_node
        install_pnpm
        install_python
        install_docker
        install_make
        install_openssl
        header "Done — system dependencies installed"
        ;;
    --docker)
        header "Docker-only mode"
        install_docker
        setup_env
        create_dirs
        docker_up
        print_summary
        ;;
    *)
        header "1/4 — System Dependencies"
        install_package_manager
        install_git
        install_node
        install_pnpm
        install_python
        install_docker
        install_make
        install_openssl

        header "2/4 — Project Configuration"
        setup_env
        create_dirs

        header "3/4 — Project Dependencies"
        install_project_deps

        header "4/4 — Docker Build & Launch"
        docker_up
        print_summary
        ;;
esac
