#!/usr/bin/env bash
set -e

VERSION=0.0.10
IMAGE=ghcr.io/teiddy0207/pipevid-frontend:$VERSION

docker build -f Dockerfile -t $IMAGE \
  --build-arg NEXT_PUBLIC_API_URL=https://pipevid.quanh.top/v1 \
  --build-arg NEXT_PUBLIC_MINIO_URL=https://media.quanh.top \
  --build-arg NEXT_PUBLIC_SRS_URL=https://pipevid.quanh.top/srs \
  --build-arg NEXT_PUBLIC_RTMP_SERVER_URL=rtmp://pipevid.quanh.top:1935/live . --progress=plain

docker push $IMAGE

docker image rm $IMAGE
