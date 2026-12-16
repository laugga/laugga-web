# From laugga/ops-templates: change it there.
NPM            ?= npm
BIN            := node_modules/.bin
LOGS           := build/logs
RESULTS        := build/results
COVERAGE       := build/coverage
STEP_ERRORS    := error|warn|✘|✖|failed|FAIL
VERSION_SH     := scripts/version.sh
PAGE_WEIGHT_KB ?= 300

.DEFAULT_GOAL := help
.PHONY: help check lint lint-fix lint-baseline-update analyze build run clean test test-unit test-ui \
	test-architecture coverage-floor-update

help:
	@awk 'BEGIN {FS = ":.*?## "} /^##@ / {printf "\n%s\n", substr($$0, 5)} \
		/^[a-zA-Z_-]+:.*?## / {printf "  make %-23s %s\n", $$1, $$2}' \
		$(wordlist 2,99,$(MAKEFILE_LIST)) $(firstword $(MAKEFILE_LIST))

step = mkdir -p $(LOGS); $(2) > $(LOGS)/$(1).log 2>&1 || { \
	{ grep -E '$(STEP_ERRORS)' $(LOGS)/$(1).log || tail -n 20 $(LOGS)/$(1).log; } | head -30; \
	echo "$(1): FAILED, full log in $(LOGS)/$(1).log"; exit 1; }

script   = node scripts/$(1).mjs
summary  = $(call script,test-summary) $(1) $(RESULTS)/$(1).json
jscpd    = $(BIN)/jscpd --silent --format typescript,javascript,astro --baseline .jscpd-baseline.json src

node_modules: package.json package-lock.json
	@$(call step,install,$(NPM) ci)
	@touch node_modules

ENVIRONMENT ?= development
export ENVIRONMENT

SOURCES ?= $(shell find src public astro.config.mjs -type f 2>/dev/null)
# By value, as make reads dates to the second: a build a second old would pass for one
# made after switching environment.
BUILT_FOR_FILE := .astro/environment
BUILT_FOR      := $(shell cat $(BUILT_FOR_FILE) 2>/dev/null)

.PHONY: FORCE
FORCE:

# The build depends on what names the dependencies, and node_modules only has to
# be there: tools write caches into it, so its date says nothing about the build.
dist/index.html: package.json package-lock.json $(SOURCES) $(if $(filter $(BUILT_FOR),$(ENVIRONMENT)),,FORCE) | node_modules
	@$(call step,build,$(NPM) run build)
	@mkdir -p $(dir $(BUILT_FOR_FILE)) && echo '$(ENVIRONMENT)' > $(BUILT_FOR_FILE)

##@ Before each push

check: lint analyze test-unit test-architecture ## Everything a push must pass

##@ Lint and analyze

# astro check first: it writes the types of Astro's own modules, which ESLint's typed rules read.
lint: node_modules ## ESLint, Prettier, astro check, the custom rules' fixtures, the docs and the baselines; reads only
	@$(call step,lint-astro,$(BIN)/astro check)
	@$(call step,lint-eslint,$(BIN)/eslint --max-warnings 0 .)
	@$(call step,lint-format,$(BIN)/prettier --check .)
	@$(call step,lint-rules,scripts/lint-rules.sh check)
	@$(call step,lint-docs,$(call script,docs) check $(MAKEFILE_LIST))
	@$(call step,lint-baselines,$(call script,baselines) check eslint-suppressions.json .jscpd-baseline.json \
		-- eslint.config.js eslint.practice.js make/common.mk)
	@echo "lint: ok"

lint-fix: node_modules ## Apply every automatic fix: ESLint's, then Prettier's
	$(BIN)/eslint --fix .
	$(BIN)/prettier --write .

lint-baseline-update: node_modules ## Freeze today's ESLint findings and copied code into their baselines, for a new rule
	$(BIN)/eslint . --prune-suppressions || true
	$(BIN)/eslint . --suppress-all || true
	$(jscpd) --update-baseline

analyze: node_modules dist/index.html ## Unused code (Knip), copied code (jscpd), page weight, known vulnerabilities
	@$(call step,analyze-unused,$(BIN)/knip)
	@$(call step,analyze-copies,$(jscpd) --fail-on-new-clones)
	@$(call step,analyze-weight,$(call script,page-weight) check dist $(PAGE_WEIGHT_KB))
	@$(call step,analyze-audit,$(NPM) audit --omit=dev --audit-level=high)
	@echo "analyze: ok"

##@ Build and run

build: dist/index.html ## Build the site into dist/
	@echo "build: ok"

run: node_modules ## Serve the site with the dev server at http://localhost:4321
	$(NPM) run dev

LOGS_THEN ?=

logs: ## Print the end of each step's log, or one: make logs STEP=<step>
	@for f in $(if $(STEP),$(LOGS)/$(STEP).log,$(LOGS)/*.log); do \
		[ -f "$$f" ] || continue; echo "== $$f"; tail -n 200 "$$f"; done
	@$(LOGS_THEN)

.PHONY: logs


clean: ## Remove dist/, build/ and Astro's caches
	rm -rf dist build .astro node_modules/.astro node_modules/.vite

##@ Test

test: test-unit test-ui test-architecture ## Every test

test-unit: dist/index.html ## Vitest, over the built site, with line coverage held to .coverage-floor
	@mkdir -p $(RESULTS) $(LOGS); $(BIN)/vitest run --coverage --reporter=json \
		--outputFile=$(RESULTS)/test-unit.json > $(LOGS)/test-unit.log 2>&1; status=$$?; \
		$(call summary,test-unit); [ $$status -eq 0 ] || exit $$status; $(call script,coverage) check $(COVERAGE)/coverage-summary.json

coverage-floor-update: test-unit ## Raise .coverage-floor to today's line coverage
	@$(call script,coverage) floor-update $(COVERAGE)/coverage-summary.json

test-ui: dist/index.html ## Playwright: the built site on desktop and phone, with axe on every page
	@mkdir -p $(RESULTS) $(LOGS); PLAYWRIGHT_JSON_OUTPUT_FILE=$(RESULTS)/test-ui.json $(BIN)/playwright test \
		--config tests/ui/playwright.config.ts --reporter=json > $(LOGS)/test-ui.log 2>&1; status=$$?; \
		$(call summary,test-ui); exit $$status

test-architecture: node_modules ## The architecture rules a tool can hold (dependency-cruiser)
	@$(call step,test-architecture,$(BIN)/depcruise src --config tests/architecture/dependency-cruiser.cjs \
		--output-type err-long)
	@echo "test-architecture: ok"

##@ Version

export VERSION_TASK_PREFIXES

version: ## Print LANE, VERSION, BUILD_NUMBER, FULL_VERSION and COMMIT
	@$(VERSION_SH)

check-deployable: ## Refuse unless every change is committed and pushed
	@$(VERSION_SH) check-deployable

check-release: ## Refuse unless HEAD is a final X.Y.Z tag on dev or a release/X.Y.Z branch
	@$(VERSION_SH) check-release

.PHONY: version check-deployable check-release

