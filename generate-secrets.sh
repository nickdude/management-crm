#!/bin/bash

# ============================================
# Generate Secure Secrets for CRM Deployment
# ============================================

echo "=========================================="
echo "CRM Application - Secret Generation Script"
echo "=========================================="
echo ""

# Generate secrets
JWT_SECRET=$(openssl rand -base64 32)
JWT_REFRESH_SECRET=$(openssl rand -base64 32)
DB_PASSWORD=$(openssl rand -base64 24)
REDIS_PASSWORD=$(openssl rand -base64 24)

echo "Generated Secure Secrets:"
echo "========================="
echo ""
echo "JWT_SECRET="
echo "$JWT_SECRET"
echo ""
echo "JWT_REFRESH_SECRET="
echo "$JWT_REFRESH_SECRET"
echo ""
echo "DB_PASSWORD (PostgreSQL)="
echo "$DB_PASSWORD"
echo ""
echo "REDIS_PASSWORD="
echo "$REDIS_PASSWORD"
echo ""

# Save to file
SECRETS_FILE=".secrets.$(date +%Y%m%d-%H%M%S)"
cat > "$SECRETS_FILE" << EOF
# CRM Application - Generated Secrets
# Generated: $(date)
# KEEP THIS FILE SECURE - DO NOT COMMIT TO GIT

JWT_SECRET=$JWT_SECRET
JWT_REFRESH_SECRET=$JWT_REFRESH_SECRET
DB_PASSWORD=$DB_PASSWORD
REDIS_PASSWORD=$REDIS_PASSWORD
EOF

echo "✅ Secrets saved to: $SECRETS_FILE"
echo ""
echo "Next steps:"
echo "1. Open your .env file: nano .env"
echo "2. Update these values:"
echo "   - JWT_SECRET=$JWT_SECRET"
echo "   - JWT_REFRESH_SECRET=$JWT_REFRESH_SECRET"
echo "   - DB_PASSWORD=$DB_PASSWORD"
echo "   - REDIS_PASSWORD=$REDIS_PASSWORD"
echo "3. Delete $SECRETS_FILE after updating .env"
echo ""
echo "⚠️  IMPORTANT: Never commit .env or .secrets.* files to git"
