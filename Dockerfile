# One image bundling a Liquid full node (elementsd) and its Electrum indexer
# (electrs, built --features liquid), supervised by a small entrypoint that
# forwards SIGTERM to both. Build inputs live in ./docker/.

# ─── Stage 1: build electrs from source (Blockstream electrs, --features liquid) ───
FROM rust:1.85-slim-bookworm AS electrs-build

RUN apt-get update && apt-get install -y --no-install-recommends \
    git build-essential pkg-config libssl-dev clang cmake \
    && rm -rf /var/lib/apt/lists/*

ARG ELECTRS_GIT_URL=https://github.com/Blockstream/electrs.git
ARG ELECTRS_GIT_REF=503b740cce2133fd07f451cbe93249a4e092b300
ARG ELECTRS_GIT_BRANCH=new-index

WORKDIR /build
RUN git clone --depth 1 --branch ${ELECTRS_GIT_BRANCH} ${ELECTRS_GIT_URL} . \
    && if [ "${ELECTRS_GIT_REF}" != "${ELECTRS_GIT_BRANCH}" ]; then \
         git fetch --depth 1 origin ${ELECTRS_GIT_REF} && git checkout ${ELECTRS_GIT_REF}; \
       fi

COPY docker/patches/ /build/patches/
RUN for p in /build/patches/*.patch; do \
        echo "Applying $p"; git apply --check "$p" && git apply "$p"; \
    done

RUN cargo build --release --features liquid --locked

# ─── Stage 2: elementsd binaries from Blockstream's published image ───
# Publishes both linux/amd64 and linux/arm64, so this stage cross-builds cleanly.
# The image is Debian 12 bookworm (same base as the runtime stage) and the
# binaries are statically linked apart from glibc, so copying them is safe.
FROM blockstream/elementsd:23.3.3 AS elements

# ─── Stage 3: runtime ───
FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    netcat-openbsd ca-certificates tini jq \
    && rm -rf /var/lib/apt/lists/*

COPY --from=elements /usr/local/bin/elementsd /usr/local/bin/elements-cli /usr/local/bin/
COPY --from=electrs-build /build/target/release/electrs /usr/local/bin/electrs

# Fail the build loudly if any bundled binary has an unsatisfied shared-library
# dependency in this slim runtime (re-checked whenever a pin is bumped).
RUN ! (ldd /usr/local/bin/elementsd /usr/local/bin/elements-cli /usr/local/bin/electrs 2>&1 | grep -i 'not found') \
    && echo "shared-library deps satisfied"

# Static, chain-neutral node config (the entrypoint templates network/proxy/datadir).
COPY docker/elementsd.conf /usr/local/share/elementsd.conf
# Shared env-driven supervisor (used directly on StartOS 0.4.x and for plain
# `docker run`), plus the 0.3.x config.yaml-driven shim that execs it, and the
# in-container health-check script the 0.3.x package injects.
COPY docker_entrypoint_040.sh /usr/local/bin/docker_entrypoint_040.sh
COPY docker_entrypoint.sh /usr/local/bin/docker_entrypoint.sh
COPY assets/scripts/health-check.sh /usr/local/bin/health-check.sh
RUN chmod +x /usr/local/bin/docker_entrypoint_040.sh \
    /usr/local/bin/docker_entrypoint.sh \
    /usr/local/bin/health-check.sh

# Both processes run as root so the 0600 cookie elementsd writes is readable by
# electrs, and RocksDB does not crash on a root-owned data volume.

# Electrum protocol (the indexer binds this; StartOS fronts it on the interface).
EXPOSE 50001

# tini reaps zombies; the entrypoint supervises elementsd + electrs and forwards SIGTERM.
ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/docker_entrypoint_040.sh"]
