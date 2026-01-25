#!/bin/bash

# ============================================
# CRM Application - Docker Deployment Script
# ============================================
# This script automates the deployment process

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
APP_DIR=$(pwd)
BACKUP_DIR="$APP_DIR/backups"
LOG_DIR="$APP_DIR/logs"

# Functions
print_header() {
    echo -e "\n${GREEN}================================${NC}"
    echo -e "${GREEN}$1${NC}"
    echo -e "${GREEN}================================${NC}\n"
}

print_info() {
    echo -e "${YELLOW}ℹ️  $1${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

check_prerequisites() {
    print_header "Checking Prerequisites"
    
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed"
        exit 1
    fi
    print_success "Docker found: $(docker --version)"
    
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose is not installed"
        exit 1
    fi
    print_success "Docker Compose found: $(docker-compose --version)"
    
    if ! command -v git &> /dev/null; then
        print_error "Git is not installed"
        exit 1
    fi
    print_success "Git found: $(git --version)"
}

setup_environment() {
    print_header "Setting Up Environment"
    
    # Create directories
    mkdir -p "$BACKUP_DIR"
    mkdir -p "$LOG_DIR"
    print_success "Created backup and log directories"
    
    # Check if .env exists
    if [ ! -f "$APP_DIR/.env" ]; then
        print_info "Creating .env file from template..."
        cp "$APP_DIR/.env.backend.example" "$APP_DIR/.env"
        print_info "⚠️  Please update $APP_DIR/.env with your configuration"
        print_info "Generated JWT secrets:"
        echo "  JWT_SECRET=$(openssl rand -base64 32)"
        echo "  JWT_REFRESH_SECRET=$(openssl rand -base64 32)"
        read -p "Press Enter to continue after updating .env..."
    else
        print_success ".env file exists"
    fi
}

build_images() {
    print_header "Building Docker Images"
    
    print_info "Building images (this may take 5-10 minutes)..."
    docker-compose build 2>&1 | tee "$LOG_DIR/build-$(date +%Y%m%d-%H%M%S).log"
    
    print_success "Images built successfully"
}

start_services() {
    print_header "Starting Services"
    
    print_info "Starting Docker containers..."
    docker-compose up -d
    
    print_info "Waiting for services to become healthy..."
    sleep 10
    
    # Check service status
    docker-compose ps
}

setup_database() {
    print_header "Setting Up Database"
    
    print_info "Running Prisma migrations..."
    docker-compose exec -T backend npx prisma migrate deploy
    
    print_info "Seeding database with test data..."
    docker-compose exec -T backend npm run seed
    
    print_success "Database setup completed"
    
    print_info "\n📋 Login Credentials:"
    echo "  Super Admin:"
    echo "    Email: superadmin@crm.com"
    echo "    Password: password123"
    echo ""
    echo "  Admin 1:"
    echo "    Email: admin1@techsolutions.com"
    echo "    Password: password123"
}

verify_deployment() {
    print_header "Verifying Deployment"
    
    print_info "Checking service health..."
    
    # Check backend
    if curl -s http://localhost:5001/api/v1/health > /dev/null; then
        print_success "Backend is healthy"
    else
        print_error "Backend health check failed"
    fi
    
    # Check frontend
    if curl -s http://localhost:3000 > /dev/null; then
        print_success "Frontend is running"
    else
        print_error "Frontend health check failed"
    fi
    
    # Check database
    if docker-compose exec -T postgres pg_isready -U crm_user > /dev/null 2>&1; then
        print_success "PostgreSQL is healthy"
    else
        print_error "PostgreSQL health check failed"
    fi
    
    # Check Redis
    if docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; then
        print_success "Redis is healthy"
    else
        print_error "Redis health check failed"
    fi
}

show_summary() {
    print_header "Deployment Summary"
    
    echo -e "Application URL:"
    echo -e "  ${YELLOW}Frontend:${NC} http://localhost:3000"
    echo -e "  ${YELLOW}Backend API:${NC} http://localhost:5001/api/v1"
    echo -e "  ${YELLOW}Nginx:${NC} http://localhost"
    echo ""
    echo -e "Database:"
    echo -e "  ${YELLOW}Host:${NC} localhost:5432"
    echo -e "  ${YELLOW}User:${NC} crm_user"
    echo -e "  ${YELLOW}Database:${NC} crm_db"
    echo ""
    echo -e "Redis:"
    echo -e "  ${YELLOW}Host:${NC} localhost:6379"
    echo ""
    echo -e "Useful Commands:"
    echo -e "  ${YELLOW}View logs:${NC} docker-compose logs -f"
    echo -e "  ${YELLOW}Stop services:${NC} docker-compose down"
    echo -e "  ${YELLOW}Backup database:${NC} docker-compose exec postgres pg_dump -U crm_user crm_db > backups/backup-\$(date +%Y%m%d-%H%M%S).sql"
    echo -e "  ${YELLOW}Update app:${NC} git pull && docker-compose build && docker-compose up -d"
}

create_backup() {
    print_header "Creating Database Backup"
    
    BACKUP_FILE="$BACKUP_DIR/backup-$(date +%Y%m%d-%H%M%S).sql"
    print_info "Creating backup: $BACKUP_FILE"
    
    docker-compose exec -T postgres pg_dump -U crm_user crm_db > "$BACKUP_FILE"
    
    print_success "Backup created: $BACKUP_FILE"
}

show_logs() {
    print_header "Service Logs"
    docker-compose logs --tail=50
}

restart_services() {
    print_header "Restarting Services"
    docker-compose restart
    print_success "Services restarted"
}

# Main Menu
show_menu() {
    echo ""
    echo "Select an option:"
    echo "1) Full Deployment (prerequisites → build → start → setup → verify)"
    echo "2) Check Prerequisites"
    echo "3) Setup Environment"
    echo "4) Build Images"
    echo "5) Start Services"
    echo "6) Setup Database (migrate + seed)"
    echo "7) Verify Deployment"
    echo "8) View Logs"
    echo "9) Restart Services"
    echo "10) Create Database Backup"
    echo "11) Exit"
    echo ""
}

# Main Script
if [ $# -eq 0 ]; then
    # Interactive mode
    while true; do
        show_menu
        read -p "Enter your choice (1-11): " choice
        
        case $choice in
            1)
                check_prerequisites
                setup_environment
                build_images
                start_services
                sleep 15
                setup_database
                verify_deployment
                show_summary
                ;;
            2) check_prerequisites ;;
            3) setup_environment ;;
            4) build_images ;;
            5) start_services ;;
            6) setup_database ;;
            7) verify_deployment ;;
            8) show_logs ;;
            9) restart_services ;;
            10) create_backup ;;
            11)
                print_info "Exiting..."
                exit 0
                ;;
            *)
                print_error "Invalid option. Please try again."
                ;;
        esac
    done
else
    # Command line mode
    case "$1" in
        deploy)
            check_prerequisites
            setup_environment
            build_images
            start_services
            sleep 15
            setup_database
            verify_deployment
            show_summary
            ;;
        check) check_prerequisites ;;
        setup) setup_environment ;;
        build) build_images ;;
        start) start_services ;;
        database) setup_database ;;
        verify) verify_deployment ;;
        logs) show_logs ;;
        restart) restart_services ;;
        backup) create_backup ;;
        *)
            echo "Usage: $0 {deploy|check|setup|build|start|database|verify|logs|restart|backup}"
            echo ""
            echo "Options:"
            echo "  deploy    - Full deployment process"
            echo "  check     - Check prerequisites"
            echo "  setup     - Setup environment"
            echo "  build     - Build Docker images"
            echo "  start     - Start services"
            echo "  database  - Setup and seed database"
            echo "  verify    - Verify deployment"
            echo "  logs      - Show service logs"
            echo "  restart   - Restart services"
            echo "  backup    - Create database backup"
            echo ""
            echo "Run without arguments for interactive menu"
            exit 1
            ;;
    esac
fi
