# ─────────────────────────────────────────────────────────────────────────────
# BO Crédit Front — Makefile
# Usage : make <cible>
# ─────────────────────────────────────────────────────────────────────────────

.DEFAULT_GOAL := help
SHELL          := /bin/bash

# ── Variables ─────────────────────────────────────────────────────────────────
IMAGE_NAME     := cbao/bo-credit-front
CONTAINER_NAME := bo-credit-front
PORT           := 4200
NODE_VERSION   := $(shell node -v 2>/dev/null || echo "non installé")

# Couleurs terminal
CYAN  := \033[0;36m
GREEN := \033[0;32m
YELLOW:= \033[0;33m
RED   := \033[0;31m
RESET := \033[0m

# ─────────────────────────────────────────────────────────────────────────────
# 🆘  Aide
# ─────────────────────────────────────────────────────────────────────────────
.PHONY: help
help: ## 📋 Affiche cette aide
	@echo ""
	@echo "  $(CYAN)BO Crédit Front — commandes disponibles$(RESET)"
	@echo "  ─────────────────────────────────────────"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-22s$(RESET) %s\n", $$1, $$2}'
	@echo ""

# ─────────────────────────────────────────────────────────────────────────────
# 🔧  Développement local (sans Docker)
# ─────────────────────────────────────────────────────────────────────────────
.PHONY: install
install: ## 📦 Installe les dépendances npm
	@echo "$(CYAN)→ npm ci --legacy-peer-deps$(RESET)"
	npm ci --legacy-peer-deps

.PHONY: dev
dev: ## 🚀 Lance le serveur de développement (ng serve)
	@echo "$(CYAN)→ ng serve sur http://localhost:$(PORT)$(RESET)"
	npm run start

.PHONY: build
build: ## 🏗️  Build de production Angular
	@echo "$(CYAN)→ ng build --configuration production$(RESET)"
	npm run build -- --configuration production

.PHONY: build-dev
build-dev: ## 🏗️  Build de développement Angular
	@echo "$(CYAN)→ ng build --configuration development$(RESET)"
	npm run build -- --configuration development

# ─────────────────────────────────────────────────────────────────────────────
# 🧪  Tests
# ─────────────────────────────────────────────────────────────────────────────
.PHONY: test
test: ## 🧪 Lance tous les tests unitaires (Vitest)
	@echo "$(CYAN)→ ng test$(RESET)"
	npm run test

.PHONY: test-watch
test-watch: ## 👁️  Lance les tests en mode watch
	@echo "$(CYAN)→ ng test --watch$(RESET)"
	npm run test -- --watch

.PHONY: test-coverage
test-coverage: ## 📊 Lance les tests avec rapport de couverture
	@echo "$(CYAN)→ ng test --coverage$(RESET)"
	npm run test -- --coverage

# ─────────────────────────────────────────────────────────────────────────────
# 🐳  Docker
# ─────────────────────────────────────────────────────────────────────────────
.PHONY: docker-build
docker-build: ## 🐳 Build l'image Docker de production
	@echo "$(CYAN)→ docker build -t $(IMAGE_NAME)$(RESET)"
	docker build -t $(IMAGE_NAME):latest .

.PHONY: up
up: ## ▶️  Lance les conteneurs (docker compose up -d)
	@echo "$(CYAN)→ docker compose up -d$(RESET)"
	docker compose up -d
	@echo "$(GREEN)✔ Application disponible sur http://localhost:$(PORT)$(RESET)"

.PHONY: up-build
up-build: ## 🔄 Build + lance les conteneurs
	@echo "$(CYAN)→ docker compose up -d --build$(RESET)"
	docker compose up -d --build
	@echo "$(GREEN)✔ Application disponible sur http://localhost:$(PORT)$(RESET)"

.PHONY: down
down: ## ⏹️  Arrête et supprime les conteneurs
	@echo "$(CYAN)→ docker compose down$(RESET)"
	docker compose down

.PHONY: stop
stop: ## ⏸️  Arrête les conteneurs (sans les supprimer)
	@echo "$(CYAN)→ docker compose stop$(RESET)"
	docker compose stop

.PHONY: restart
restart: ## 🔁 Redémarre les conteneurs
	@echo "$(CYAN)→ docker compose restart$(RESET)"
	docker compose restart
	@echo "$(GREEN)✔ Conteneurs redémarrés$(RESET)"

.PHONY: logs
logs: ## 📜 Affiche les logs en temps réel
	docker compose logs -f --tail=100

.PHONY: logs-app
logs-app: ## 📜 Logs du conteneur front uniquement
	docker compose logs -f --tail=100 $(CONTAINER_NAME)

.PHONY: ps
ps: ## 📋 Statut des conteneurs
	docker compose ps

.PHONY: shell
shell: ## 🐚 Ouvre un shell dans le conteneur front
	docker exec -it $(CONTAINER_NAME) sh

# ─────────────────────────────────────────────────────────────────────────────
# 🧹  Nettoyage
# ─────────────────────────────────────────────────────────────────────────────
.PHONY: clean
clean: ## 🧹 Supprime le dossier dist/ et .angular/
	@echo "$(YELLOW)→ Suppression de dist/ et .angular/$(RESET)"
	rm -rf dist/ .angular/

.PHONY: clean-docker
clean-docker: down ## 🧹 Supprime conteneurs + image Docker locale
	@echo "$(YELLOW)→ Suppression de l'image $(IMAGE_NAME)$(RESET)"
	docker rmi $(IMAGE_NAME):latest 2>/dev/null || true
	docker image prune -f

.PHONY: clean-all
clean-all: clean clean-docker ## 🧹 Nettoyage complet (dist + Docker)
	@echo "$(YELLOW)→ Suppression de node_modules/$(RESET)"
	rm -rf node_modules/

# ─────────────────────────────────────────────────────────────────────────────
# 🔍  Qualité
# ─────────────────────────────────────────────────────────────────────────────
.PHONY: lint
lint: ## 🔍 Vérifie le code avec ESLint (si configuré)
	@echo "$(CYAN)→ ng lint$(RESET)"
	npx ng lint 2>/dev/null || echo "$(YELLOW)⚠ ESLint non configuré$(RESET)"

.PHONY: typecheck
typecheck: ## ✅ Vérifie les types TypeScript
	@echo "$(CYAN)→ tsc --noEmit$(RESET)"
	npx tsc --noEmit
	@echo "$(GREEN)✔ Pas d'erreur TypeScript$(RESET)"

.PHONY: typecheck-spec
typecheck-spec: ## ✅ Vérifie les types des fichiers de tests
	@echo "$(CYAN)→ tsc --noEmit -p tsconfig.spec.json$(RESET)"
	npx tsc --noEmit -p tsconfig.spec.json
	@echo "$(GREEN)✔ Pas d'erreur TypeScript (tests)$(RESET)"

# ─────────────────────────────────────────────────────────────────────────────
# ℹ️   Informations
# ─────────────────────────────────────────────────────────────────────────────
.PHONY: info
info: ## ℹ️  Affiche les informations de l'environnement
	@echo ""
	@echo "  $(CYAN)Environnement$(RESET)"
	@echo "  ─────────────────────────────────"
	@echo "  Node.js  : $(NODE_VERSION)"
	@echo "  npm      : $$(npm -v 2>/dev/null || echo 'non installé')"
	@echo "  Docker   : $$(docker -v 2>/dev/null || echo 'non installé')"
	@echo "  Image    : $(IMAGE_NAME):latest"
	@echo "  Port     : $(PORT)"
	@echo ""
