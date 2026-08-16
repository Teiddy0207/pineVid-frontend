/**
 * System Centralized Configuration
 * Reads from process.env with fallback defaults for local development.
 * All public URLs must be configured here for production deployment compatibility.
 */

export const config = {
  // Main Backend REST API URL (Go App)
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/v1',

  // Live Streaming Media Server URL (SRS HTTP/HLS Server - Port 8082)
  srsUrl: process.env.NEXT_PUBLIC_SRS_URL || 'http://localhost:8082',

  // Object Storage VOD URL (MinIO S3 - Port 9000)
  minioUrl: process.env.NEXT_PUBLIC_MINIO_URL || 'http://localhost:9000',

  // RTMP Encoder Ingestion Server URL (Port 1935)
  rtmpServerUrl: process.env.NEXT_PUBLIC_RTMP_SERVER_URL || 'rtmp://localhost:1935/live',
}

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/v1$/, '') : 'http://localhost:8080'

