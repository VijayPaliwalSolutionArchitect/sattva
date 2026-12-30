"""Media object storage adapter: MinIO / S3-compatible with local disk fallback."""

from __future__ import annotations

import hashlib
import hmac
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import httpx

from app.core.config import SattvaSettings

UPLOAD_MEDIA_DIR = Path(__file__).resolve().parents[3] / "uploads" / "media"
UPLOAD_MEDIA_DIR.mkdir(parents=True, exist_ok=True)


def _sign_s3_v4(
    method: str,
    host: str,
    path: str,
    payload_hash: str,
    access_key: str,
    secret_key: str,
    region: str = "us-east-1",
) -> dict[str, str]:
    """Build AWS Signature V4 headers for MinIO PUT Object."""
    now = datetime.now(UTC)
    amz_date = now.strftime("%Y%m%dT%H%M%SZ")
    date_stamp = now.strftime("%Y%m%d")

    canonical_headers = f"host:{host}\nx-amz-content-sha256:{payload_hash}\nx-amz-date:{amz_date}\n"
    signed_headers = "host;x-amz-content-sha256;x-amz-date"
    canonical_request = f"{method}\n{path}\n\n{canonical_headers}\n{signed_headers}\n{payload_hash}"

    scope = f"{date_stamp}/{region}/s3/aws4_request"
    string_to_sign = (
        f"AWS4-HMAC-SHA256\n{amz_date}\n{scope}\n"
        f"{hashlib.sha256(canonical_request.encode('utf-8')).hexdigest()}"
    )

    def _hmac(key: bytes, msg: str) -> bytes:
        return hmac.new(key, msg.encode("utf-8"), hashlib.sha256).digest()

    k_date = _hmac(f"AWS4{secret_key}".encode("utf-8"), date_stamp)
    k_region = _hmac(k_date, region)
    k_service = _hmac(k_region, "s3")
    k_signing = _hmac(k_service, "aws4_request")
    signature = hmac.new(k_signing, string_to_sign.encode("utf-8"), hashlib.sha256).hexdigest()

    return {
        "x-amz-date": amz_date,
        "x-amz-content-sha256": payload_hash,
        "Authorization": (
            f"AWS4-HMAC-SHA256 Credential={access_key}/{scope}, "
            f"SignedHeaders={signed_headers}, Signature={signature}"
        ),
    }


async def store_media_object(
    filename: str,
    raw_bytes: bytes,
    content_type: str,
    settings: SattvaSettings,
    prefer_minio: bool = True,
) -> dict[str, Any]:
    """Store media bytes in MinIO if configured & reachable, else local /uploads/media."""
    if prefer_minio and settings.minio_endpoint.strip():
        scheme = "https" if settings.minio_secure else "http"
        host = settings.minio_endpoint.strip().rstrip("/")
        object_path = f"/{settings.minio_bucket}/{filename}"
        url = f"{scheme}://{host}{object_path}"
        payload_hash = hashlib.sha256(raw_bytes).hexdigest()
        headers = _sign_s3_v4(
            "PUT",
            host,
            object_path,
            payload_hash,
            settings.minio_access_key,
            settings.minio_secret_key,
        )
        headers["Content-Type"] = content_type
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.put(url, content=raw_bytes, headers=headers)
                if resp.status_code in {200, 201, 204}:
                    return {"backend": "minio", "url": url}
        except Exception:
            pass

    dest = UPLOAD_MEDIA_DIR / filename
    dest.write_bytes(raw_bytes)
    return {"backend": "local", "url": f"/uploads/media/{filename}"}
