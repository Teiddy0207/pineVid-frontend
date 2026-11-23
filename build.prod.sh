#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
export DOCKER_BUILDKIT=1

VERSION=0.0.18
IMAGE=ghcr.io/teiddy0207/pipevid-frontend:$VERSION

docker build -f Dockerfile -t $IMAGE \
  --build-arg NEXT_PUBLIC_API_URL=https://pipevid.quanh.top/v1 \
  --build-arg NEXT_PUBLIC_MINIO_URL=https://media.quanh.top \
  --build-arg NEXT_PUBLIC_SRS_URL=https://pipevid.quanh.top/srs \
  --build-arg NEXT_PUBLIC_RTMP_SERVER_URL=rtmp://pipevid.quanh.top:1935/live . --progress=plain

docker push $IMAGE

# Keep the image and BuildKit cache for subsequent builds.
