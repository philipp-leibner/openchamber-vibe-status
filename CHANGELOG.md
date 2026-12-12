# Changelog

All notable changes to this project are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/). Releases are cut by [release-please](https://github.com/googleapis/release-please) from [Conventional Commits](https://www.conventionalcommits.org/).

## [0.2.1](https://github.com/philipp-leibner/openchamber-vibe-status/compare/v0.2.0...v0.2.1) (2026-12-12)


### Bug Fixes

* **windows:** find Vibe's interpreter and uv tool directory ([3bc55e7](https://github.com/philipp-leibner/openchamber-vibe-status/commit/3bc55e75291ef8351990dc3c38319c003b436692))

## [0.2.0](https://github.com/philipp-leibner/openchamber-vibe-status/compare/v0.1.0...v0.2.0) (2026-12-04)

Supports Mistral Vibe 3.2.

### Bug Fixes

* **service:** resolve the credential with Vibe 3.2's `default_platform_credentials`. On 3.2 the Usage card failed with a `TypeError` ([abe5cb6](https://github.com/philipp-leibner/openchamber-vibe-status/commit/abe5cb6))

### Documentation

* Vibe 3.2 installs on Python 3.12 or newer, so the `--python 3.12` pin is gone ([cd632b0](https://github.com/philipp-leibner/openchamber-vibe-status/commit/cd632b0))

## [0.1.0](https://github.com/philipp-leibner/openchamber-vibe-status/commits/v0.1.0) (2026-12-03)

First release, for Mistral Vibe 3.1.

### Features

* Usage-page card with the monthly Vibe allowance: plan, usage, reset date, pay-as-you-go
* rail panel with the same numbers and a picker for Vibe's default model
* the Mistral mark as the logo of the `vibe` provider

### Bug Fixes

* **service:** load `$VIBE_HOME/.env` before resolving the credential
* **manifest:** declare the `vibe` provider for the quota role
* send `resetAt` in epoch milliseconds
* process hygiene, a race, a timeout and stale state in the service
