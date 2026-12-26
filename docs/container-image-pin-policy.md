# Container image pin policy

DR-PB-10 treats the Maven builder, ParaBank runtime base, and k6 performance-smoke runner
as immutable execution inputs. Their single tracked source is
`config/container-image-pins.psd1`: every entry must contain a readable exact version tag
and a reviewed `sha256` multi-platform index digest.

## Current reviewed pins

`config/container-image-pins.psd1` is the single source of truth; this table is a derived
record of it and **must be updated in the same PR as any refresh**. The Maven builder digest
was resolved and reviewed on 2026-10-07 (PB-PIN-06); the unchanged ParaBank runtime digest
was resolved and reviewed on 2026-09-01 (PB-PIN-01); the k6 performance runner was promoted
into `config/container-image-pins.psd1` and live-verified on 2026-12-26 (PB-MAINT-01 / PB-3(a)):

| Purpose | Exact tag | Multi-platform index digest | Reviewed provenance |
|---|---|---|---|
| Maven builder | `maven:3.9.16-eclipse-temurin-17-noble` | `sha256:1a352420f7aba21f5ad08df31bab55f74c013fb491f1ae8ab1dd7ff9ed698584` | Docker Official Maven image; all six Linux platform descriptors retain version `3.9.16-eclipse-temurin-17-noble` and `carlossg/docker-maven` revision `1efa2614402e9645749d6e235c93ada60762b267`, over `eclipse-temurin:17-jdk-noble`. All six platform manifests were rebuilt between 2026-09-25 and 2026-10-01 with new `eclipse-temurin:17-jdk-noble` base digests (previously five on 2026-09-09, with `linux/s390x` unchanged). Temurin base contents and CVEs were not reviewed. |
| ParaBank runtime | `tomcat:10.1.57-jre21-temurin-noble` | `sha256:0d187897e49c9ef3f642f52d19db7f4eab20657f4ab086e680481e10eb69d3fa` | Docker Official Tomcat image; matches the `FROM` tag in `parasoft/parabank@d1bf006` and reports `docker-library/tomcat` revision `1609469c3fc33e26ee9b86820047588fb687220c`, over `eclipse-temurin:21-jre-noble`. |
| k6 performance runner (`K6Runner`) | `grafana/k6:2.4.0` | `sha256:d41bb79cd8de5a7ad619b53570e3712633e8bff0937010a5c6c57a4747e7a276` | Official Grafana k6 multi-platform OCI image index (`application/vnd.oci.image.index.v1+json`), live-verified 2026-12-26 and aligned with `@types/k6@^2.0.1` in `package.json`. Consumed from `config/container-image-pins.psd1` by `scripts/run-perf.mjs` and `.github/workflows/perf.yml`, and drift-checked by `scripts/build-sut.ps1 -ValidateImagePinsOnly` and `.github/workflows/pin-drift.yml`. |

**Refresh history.** The builder and runtime pins were first reviewed on 2026-08-01 under PB-CODEX-06
(`sha256:1ed5d1f5…`, `sha256:f6e69a64…`), refreshed once thereafter, and refreshed again on
2026-09-01 under PB-PIN-01 after upstream republished both exact tags with rebuilt
`eclipse-temurin`/noble bases. The intervening refresh updated the pin file without updating
this table, which is why the table now states its derived status explicitly. PB-PIN-05 refreshes
only the Maven builder after its scheduled drift signal on 2026-09-14; the exact Maven tag,
source revision, image version and Java version remain unchanged. PB-PIN-06 refreshes only the
Maven builder again on 2026-10-07 (issue #47) after all six platform manifests were rebuilt over
newer `eclipse-temurin:17-jdk-noble` bases; the tag, source revision, image version and Java
version again remain unchanged. PB-MAINT-01 (2026-12-26, Decision `PB-3(a)`) promoted `K6Runner`
(`grafana/k6:2.4.0`, replacing the untagged `grafana/k6@sha256:e7eeddf…` constant previously
duplicated in `perf.yml` and `scripts/run-perf.mjs`) into `config/container-image-pins.psd1` so
`pin-drift.yml` monitors all three images uniformly.

The local output image `parabank:d1bf006` is not an external input; it names the product
of the reviewed source, builder, and runtime pins for local Compose lifecycle commands.

### Test-tool images pinned in their runners

Some lanes run a tool image that is not part of the SUT build. These are pinned by digest in the runner that
starts them, not in `config/container-image-pins.psd1`, and the `pin-drift` lane doesn't watch them.

| Purpose | Exact tag | Multi-platform index digest | Where pinned | Reviewed provenance |
|---|---|---|---|---|
| Newman, test-style-06 (PB-STYLE-04) | `postman/newman:6.1.3-alpine` | `sha256:d9b5e780ead0026bbb37f3759cd7b10fc8a88cd4030c8266a7c5e343d75a5198` | `DEFAULT_NEWMAN_IMAGE` in `test-style-06/run.mjs`, checked by `npm run check:style-06` | Postman's official repository, last published 2024-06-10; `6.1.3-alpine` was its newest tag on 2026-12-25 (also `6`, `alpine`, `latest`). Resolved and pulled 2026-12-26: linux/amd64, created 2024-06-10T02:29:10Z, Newman 6.1.3 on **Node 16.20.2 (past end of life)**. Bundled packages were not audited and are likely to carry known advisories. Docker keeps them out of the lockfile; it doesn't remove them. A refresh to current Newman means building our own image (PB-STYLE-04 v2, D8 (b)). |

## Enforcement, and where drift is detected

Two different things are enforced in two different places (DR-PB-11). Keeping them apart is
deliberate: one is a correctness requirement, the other is a maintenance signal.

**Fatal in the build.** `scripts/build-sut.ps1` fails before packaging when the pin file or a
required tag/digest is absent or malformed, and when the pinned upstream Dockerfile's `FROM`
tag disagrees with the reviewed runtime tag. Both mean the build would otherwise consume an
unreviewed input.

**Not fatal in the build: registry drift.** The build always consumes the reviewed
`tag@sha256` references, so an upstream rebuild of an exact tag cannot change what is built.
Drift means only that the recorded digest is due a deliberate refresh. `build-sut.ps1`
therefore resolves every tag, reports **every** drifted pin as a warning (plus a
`::warning` annotation and a step-summary entry under GitHub Actions), and continues from the
reviewed digests.

**Fatal in the pin-drift lane.** `.github/workflows/pin-drift.yml` runs
`-ValidateImagePinsOnly` weekly and on dispatch. There, drift *is* the failure: the job writes
a report, raises or updates a `Container image pin drift` issue, and fails. It never runs on
`pull_request`, because it reports on the state of the registry rather than on a change.

This split exists because the earlier inline hard failure turned an expected upstream rebuild
into an outage: PB-PIN-01 records 14 consecutive nightly `perf` failures with the required
`ci` lane latently broken behind them, for a drift that never affected reproducibility.

After checking out the pinned ParaBank source, the script also compares its Dockerfile
`FROM` tag with the reviewed runtime tag. It then generates the ignored
`target-app/parabank/Dockerfile.pinned`, preserving the pinned upstream instructions while
replacing `FROM` with `tag@sha256:digest`. `docker-compose.yml` builds only that generated
Dockerfile. This makes an upstream runtime-tag change fail as stale instead of silently
changing the image or bypassing the digest.

Use the non-building validation entry point when reviewing pins. It checks every pin and
reports all of them, so a stale-pin report is complete rather than stopping at the first
mismatch:

```powershell
pwsh ./scripts/build-sut.ps1 -ValidateImagePinsOnly
```

Add `-DriftReportPath <file>` to also write the Markdown drift report the `pin-drift`
workflow uses as its issue body.

## Review and refresh procedure

Container refreshes are deliberate reviewed changes:

1. Select an exact stable Docker Official Image tag. Read the upstream image change and
   base-image provenance; do not replace an exact tag with a floating family tag.
2. Resolve the multi-platform index and inspect its platform manifests:

   ```powershell
   docker buildx imagetools inspect maven:3.9.16-eclipse-temurin-17-noble
   docker buildx imagetools inspect tomcat:10.1.57-jre21-temurin-noble
   docker buildx imagetools inspect grafana/k6:2.4.0
   ```

   Record the top-level `Digest`, not a host-specific child manifest.
3. For the runtime pin, verify that the selected tag is exactly the `FROM` image in the
   reviewed pinned ParaBank source. An upstream source-pin change and its runtime-image
   review belong in the same deliberate PR when they are coupled.
4. Update `config/container-image-pins.psd1`, retaining the readable tags and review date
   comments, and update the "Current reviewed pins" table above in the same PR. Run
   `-ValidateImagePinsOnly`; it must resolve both tags to the recorded digests.
5. Run `pwsh ./scripts/build-sut.ps1` and confirm its output names both complete
   `tag@sha256` references and BuildKit loads `Dockerfile.pinned` from the reviewed Tomcat
   digest.
6. Run the complete five-command contract in `docs/project-contract.md` and require PR CI
   to pass with teardown.
7. Record the old/new tags, digests, provenance, validation, and any exception in the PR
   and a new immutable implementation log.

Scheduled pin *detection* is now in scope (`pin-drift`, DR-PB-11): it may raise an issue
naming a candidate digest. Scheduled pin *automation* remains outside the approved cycle — no
job may open a refresh PR or edit the pin file. Every refresh still passes provenance review,
drift validation, the full gate, and owner merge.
