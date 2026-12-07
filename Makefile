# Worktree-local development stack (Windows PowerShell).
SHELL := powershell.exe
.SHELLFLAGS := -NoProfile -ExecutionPolicy Bypass -Command
.DEFAULT_GOAL := help
ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST))))

ifeq ($(firstword $(MAKECMDGOALS)),stack)
  STACK_ARGS := $(wordlist 2,$(words $(MAKECMDGOALS)),$(MAKECMDGOALS))
  ifeq ($(STACK_ARGS),run)
    STACK_TARGET := stack-run
  else ifeq ($(STACK_ARGS),stop)
    STACK_TARGET := stack-stop
  else ifeq ($(STACK_ARGS),stop docker)
    STACK_TARGET := stack-stop-docker
  else
    $(error Usage: make stack run | make stack stop [docker])
  endif
  .PHONY: $(STACK_ARGS)
  $(STACK_ARGS):
	@exit 0
endif

.PHONY: help stack stack-run stack-stop stack-stop-docker
help:
	@Write-Output 'make stack run          Start MongoDB, cloud, desktop, and configured worker/tunnel'
	@Write-Output 'make stack stop         Stop this worktree stack; keep database data'
	@Write-Output 'make stack stop docker  Also quit Docker Desktop (affects other projects)'

stack:
	@& '$(MAKE)' --no-print-directory $(STACK_TARGET); if ($$LASTEXITCODE -ne 0) { exit $$LASTEXITCODE }

stack-run:
	@& '$(ROOT)/scripts/dev.ps1'; if (-not $$?) { exit 1 }

stack-stop:
	@& '$(ROOT)/scripts/stop.ps1'; if (-not $$?) { exit 1 }

stack-stop-docker:
	@& '$(ROOT)/scripts/stop.ps1' -Docker; if (-not $$?) { exit 1 }
