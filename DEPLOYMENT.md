# 🚀 Deployment Guide - Advanced Trading Platform

This guide will help you deploy the Advanced Trading Platform to production using Docker, CI/CD pipelines, and best practices for scalability and security.

## 📋 Prerequisites

- **Docker & Docker Compose** (v20.10+)
- **Node.js** (v18+) for local development
- **PostgreSQL** (v15+) or use the provided Docker setup
- **Redis** (v7+) or use the provided Docker setup
- **Nginx** (for reverse proxy and load balancing)
- **Domain name** with SSL certificate (recommended)

## 🔧 Quick Start (Docker Compose)

### 1. Clone and Setup Environment

```bash
# Clone the repository
git clone https://github.com/your-username/trading-app.git
cd trading-app

# Copy environment file and configure
cp .env.production.example .env.production
```

### 2. Configure Environment Variables

Edit `.env.production` with your actual values:

```bash
# Required Configuration
DERIV_APP_ID=your_deriv_app_id
DB_PASSWORD=your_secure_database_password
JWT_SECRET=your_jwt_secret_key_here_make_it_long_and_secure
NEXTAUTH_SECRET=your_nextauth_secret_here
```

### 3. Deploy with Docker Compose

```bash
# Build and start all services
docker-compose up -d

# Check service status
docker-compose ps

# View logs
docker-compose logs -f trading-app
```

### 4. Initialize Database

```bash
# The database will be automatically initialized with the schema
# Check if initialization completed successfully
docker-compose logs postgres
```

### 5. Access Your Application

- **Application**: http://localhost:3000
- **MinIO Console**: http://localhost:9001
- **Database**: localhost:5432 (if needed for external access)

## 🏗️ Production Deployment Options

### Option 1: Docker Swarm (Recommended for small to medium scale)

```bash
# Initialize Docker Swarm
docker swarm init

# Deploy the stack
docker stack deploy -c docker-compose.yml trading-platform

# Scale services
docker service scale trading-platform_trading-app=3
```

### Option 2: Kubernetes (For large scale)

```bash
# Create namespace
kubectl create namespace trading-platform

# Apply configurations
kubectl apply -f k8s/

# Check deployment status
kubectl get pods -n trading-platform
```

### Option 3: Cloud Deployment

#### AWS ECS with Fargate

```bash
# Build and push to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 123456789012.dkr.ecr.us-east-1.amazonaws.com

docker build -t trading-app .
docker tag trading-app:latest 123456789012.dkr.ecr.us-east-1.amazonaws.com/trading-app:latest
docker push 123456789012.dkr.ecr.us-east-1.amazonaws.com/trading-app:latest
```

#### Google Cloud Run

```bash
# Build and deploy
gcloud builds submit --tag gcr.io/PROJECT-ID/trading-app
gcloud run deploy --image gcr.io/PROJECT-ID/trading-app --platform managed
```

#### DigitalOcean App Platform

```yaml
# app.yaml
name: trading-platform
services:
- name: web
  source_dir: /
  github:
    repo: your-username/trading-app
    branch: main
  build_command: npm run build
  run_command: npm start
  environment_slug: node-js
  instance_count: 1
  instance_size_slug: basic-xxs
  envs:
  - key: DERIV_APP_ID
    value: your_deriv_app_id
```

## 🔒 Security Configuration

### SSL/TLS Setup

1. **Using Let's Encrypt with Certbot:**

```bash
# Install certbot
sudo apt-get install certbot python3-certbot-nginx

# Generate certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

2. **Using custom SSL certificates:**

```bash
# Place your certificates
mkdir -p ssl
cp your-cert.pem ssl/cert.pem
cp your-key.pem ssl/key.pem

# Update nginx.conf to enable HTTPS
# Uncomment the SSL server block in nginx.conf
```

### Environment Security

```bash
# Set proper file permissions
chmod 600 .env.production
chown root:root .env.production

# Use Docker secrets for sensitive data
echo "your_db_password" | docker secret create db_password -
```

## 📊 Monitoring & Logging

### Application Monitoring

Add to your `docker-compose.yml`:

```yaml
  # Prometheus for metrics
  prometheus:
    image: prom/prometheus
    ports:
      - "9090:9090"
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml
    networks:
      - trading-network

  # Grafana for dashboards
  grafana:
    image: grafana/grafana
    ports:
      - "3001:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin
    networks:
      - trading-network
```

### Log Management

```bash
# Configure log rotation
echo '
/var/lib/docker/containers/*/*.log {
  rotate 7
  daily
  compress
  size=1M
  missingok
  delaycompress
  copytruncate
}
' | sudo tee /etc/logrotate.d/docker

# View application logs
docker-compose logs -f --tail=100 trading-app
```

## 🚀 CI/CD Pipeline Setup

### GitHub Actions (Already configured)

1. **Set up repository secrets:**

```bash
# In your GitHub repository settings, add these secrets:
DERIV_APP_ID
NEXT_PUBLIC_API_URL
PRODUCTION_HOST
PRODUCTION_USER
PRODUCTION_SSH_KEY
SLACK_WEBHOOK (optional)
```

2. **Deploy on push to main:**

The pipeline automatically:
- Runs tests and linting
- Builds Docker image
- Pushes to registry
- Deploys to production
- Performs health checks

### GitLab CI/CD

```yaml
# .gitlab-ci.yml
stages:
  - test
  - build
  - deploy

test:
  stage: test
  image: node:18
  script:
    - npm ci
    - npm run lint
    - npm run build

build:
  stage: build
  image: docker:latest
  services:
    - docker:dind
  script:
    - docker build -t $CI_REGISTRY_IMAGE:$CI_COMMIT_SHA .
    - docker push $CI_REGISTRY_IMAGE:$CI_COMMIT_SHA

deploy:
  stage: deploy
  script:
    - ssh $DEPLOY_USER@$DEPLOY_HOST "cd /opt/trading-app && docker-compose pull && docker-compose up -d"
  only:
    - main
```

## 📈 Performance Optimization

### Database Optimization

```sql
-- Add database indexes for better performance
CREATE INDEX CONCURRENTLY idx_trades_user_symbol ON trades(user_id, symbol);
CREATE INDEX CONCURRENTLY idx_trading_bots_user_status ON trading_bots(user_id, status);

-- Enable query optimization
ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements';
ALTER SYSTEM SET pg_stat_statements.track = all;
```

### Caching Strategy

```bash
# Redis configuration for production
echo "
maxmemory 2gb
maxmemory-policy allkeys-lru
save 900 1
save 300 10
save 60 10000
" >> redis.conf
```

### CDN Setup

```javascript
// next.config.js
const nextConfig = {
  images: {
    domains: ['your-cdn-domain.com'],
    loader: 'custom',
    loaderFile: './image-loader.js'
  },
  assetPrefix: process.env.CDN_URL,
}
```

## 🔍 Health Checks & Monitoring

### Application Health Endpoint

```bash
# Check application health
curl -f http://localhost:3000/api/health

# Expected response:
# {"status":"ok","timestamp":"2024-01-15T10:30:00.000Z","version":"1.0.0"}
```

### Database Health

```bash
# Check database connectivity
docker-compose exec postgres pg_isready -U trading_user -d trading_platform
```

### Automated Monitoring

```bash
# Create monitoring script
cat > health-check.sh << 'EOF'
#!/bin/bash
HEALTH_URL="http://localhost:3000/api/health"
if ! curl -f -s $HEALTH_URL > /dev/null; then
    echo "Health check failed, restarting services..."
    docker-compose restart trading-app
    # Send notification (Slack, email, etc.)
fi
EOF

chmod +x health-check.sh

# Add to crontab
echo "*/5 * * * * /path/to/health-check.sh" | crontab -
```

## 🛠️ Troubleshooting

### Common Issues

1. **Application won't start:**
```bash
# Check logs
docker-compose logs trading-app

# Check environment variables
docker-compose exec trading-app env | grep -E "(DERIV|DATABASE|REDIS)"
```

2. **Database connection issues:**
```bash
# Test database connectivity
docker-compose exec trading-app npm run db:test

# Check PostgreSQL logs
docker-compose logs postgres
```

3. **High memory usage:**
```bash
# Check resource usage
docker stats

# Optimize Node.js memory
echo "NODE_OPTIONS=--max-old-space-size=2048" >> .env.production
```

### Performance Issues

```bash
# Monitor application performance
docker-compose exec trading-app npm run analyze

# Check slow queries
docker-compose exec postgres psql -U trading_user -d trading_platform -c "
SELECT query, mean_time, calls 
FROM pg_stat_statements 
ORDER BY mean_time DESC 
LIMIT 10;"
```

## 📚 Maintenance

### Regular Tasks

```bash
# Update application
git pull origin main
docker-compose build --no-cache
docker-compose up -d

# Database backup
docker-compose exec postgres pg_dump -U trading_user trading_platform > backup_$(date +%Y%m%d).sql

# Clean up old images
docker system prune -f
docker image prune -a -f
```

### Scaling

```bash
# Scale application instances
docker-compose up -d --scale trading-app=3

# Add load balancer configuration
# Update nginx.conf upstream block with additional servers
```

## 📞 Support & Resources

- **Documentation**: [Full API Documentation](https://docs.trading-platform.com)
- **Community**: [Discord Server](https://discord.gg/trading-platform)
- **Issues**: [GitHub Issues](https://github.com/your-username/trading-app/issues)
- **Security**: security@trading-platform.com

---

## 🎉 Congratulations!

Your Advanced Trading Platform is now ready for production deployment. Remember to:

- ✅ Set up monitoring and alerting
- ✅ Configure automated backups
- ✅ Implement proper security measures
- ✅ Test disaster recovery procedures
- ✅ Monitor performance metrics

Happy trading! 🚀📈