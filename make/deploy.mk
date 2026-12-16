# From laugga/ops-templates: change it there.
COMMIT := $(shell git rev-parse --short HEAD 2>/dev/null)

lane-must-be = lane=$$($(VERSION_SH) lane) || exit 1; [ "$$lane" = $(1) ] || { \
	echo "$@: deploys a $(1) build, and HEAD is a $$lane build" >&2; exit 1; }

# In CI the credential is already in the environment, so a deploy refuses to build
# with it. $(1) is the goal that must be built, $(2) the command that builds it.
ci-needs-built = [ -z "$(CI)" ] || $(MAKE) -q $(1) || { \
	echo "$@: no build of $(COMMIT) yet: run $(2) before signing in" >&2; exit 1; }

FIREBASE_PROJECT            := laugga-development
FIREBASE_PRODUCTION_PROJECT := laugga-45434

##@ Ship

.PHONY: deploy-preview deploy-development deploy-production deploy-info

# $(1) is the project id, $(2) the answer that sets it.
firebase-ready = case "$(1)" in REPLACE-ME*|"") \
		echo "$(2) is still the template's placeholder: answer it with copier update first" >&2; exit 1 ;; esac; \
	command -v firebase >/dev/null || { echo "firebase CLI not found: npm i -g firebase-tools" >&2; exit 1; }

deploy-preview: check-deployable ## Deploy a Firebase Hosting preview channel named after the task, for a pull request
	@$(call firebase-ready,$(FIREBASE_PROJECT),firebase_development_project)
	@$(MAKE) --no-print-directory build ENVIRONMENT=development
	@channel=$$($(VERSION_SH) full-version | sed -E 's/\+.*$$//' | tr 'A-Z' 'a-z' | sed -E 's/[^a-z0-9-]+/-/g; s/^-+//; s/-+$$//' | cut -c1-40); \
	echo "deploying $$($(VERSION_SH) full-version) to preview channel $$channel"; \
	firebase hosting:channel:deploy "$$channel" --project $(FIREBASE_PROJECT) --expires $(PREVIEW_EXPIRES)
	@echo "deploy-preview: ok"

deploy-development: check-deployable ## Deploy dev to the Development project's site, as Deploy development does
	@$(call lane-must-be,integration)
	@$(call ci-needs-built,dist/index.html ENVIRONMENT=development,make build ENVIRONMENT=development)
	@$(call firebase-ready,$(FIREBASE_PROJECT),firebase_development_project)
	@$(MAKE) --no-print-directory build ENVIRONMENT=development
	firebase deploy --only hosting --project $(FIREBASE_PROJECT) --non-interactive
	@echo "deploy-development: ok"

deploy-production: check-deployable check-release ## Deploy a final release tag to the production project's site, as Deploy production does
	@$(call lane-must-be,public)
	@$(call ci-needs-built,dist/index.html ENVIRONMENT=production,make build ENVIRONMENT=production)
	@$(call firebase-ready,$(FIREBASE_PRODUCTION_PROJECT),firebase_production_project)
	@$(MAKE) --no-print-directory build ENVIRONMENT=production
	firebase deploy --only hosting --project $(FIREBASE_PRODUCTION_PROJECT) --non-interactive
	@echo "deploy-production: ok"

deploy-info: ## Print what the deploys upload, and where, as NAME=value lines
	$(info DEPLOYS_TO=hosting)
	$(info CI_DEPLOYS=development production)
	$(info FIREBASE_DEVELOPMENT_PROJECT=$(FIREBASE_PROJECT))
	$(info FIREBASE_CONFIG=)
	$(info FIREBASE_PRODUCTION_PROJECT=$(FIREBASE_PRODUCTION_PROJECT))
	@:
