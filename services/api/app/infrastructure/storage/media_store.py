"""Media object storage adapter: HostAsia S3, MinIO, and local disk fallback."""

from __future__ import annotations

import hashlib
import hmac
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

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
    """Build AWS Signature V4 headers for S3-compatible PUT/HEAD requests."""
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


def _parse_endpoint(raw_endpoint: str, secure_default: bool = True) -> tuple[str, str]:
    cleaned = raw_endpoint.strip().rstrip("/")
    if cleaned.startswith("http://") or cleaned.startswith("https://"):
        parsed = urlparse(cleaned)
        return parsed.scheme, parsed.netloc
    return ("https" if secure_default else "http"), cleaned


async def _put_s3_object(
    *,
    endpoint: str,
    bucket: str,
    region: str,
    access_key: str,
    secret_key: str,
    filename: str,
    raw_bytes: bytes,
    content_type: str,
    secure_default: bool = True,
) -> str:
    scheme, host = _parse_endpoint(endpoint, secure_default=secure_default)
    object_path = f"/{bucket}/{filename}"
    url = f"{scheme}://{host}{object_path}"
    payload_hash = hashlib.sha256(raw_bytes).hexdigest()
    headers = _sign_s3_v4(
        "PUT",
        host,
        object_path,
        payload_hash,
        access_key,
        secret_key,
        region=region,
    )
    headers["Content-Type"] = content_type
    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.put(url, content=raw_bytes, headers=headers)
        resp.raise_for_status()
    return url


async def test_s3_connection(settings: SattvaSettings, provider: str = "hostasia") -> dict[str, Any]:
    """Verify S3 bucket reachability & signature with a lightweight HEAD bucket check."""
    if provider == "hostasia":
        if not (settings.hostasia_s3_access_key and settings.hostasia_s3_secret_key):
            return {
                "provider": "hostasia",
                "ok": False,
                "detail": "Set SATTVA_HOSTASIA_S3_ACCESS_KEY and SATTVA_HOSTASIA_S3_SECRET_KEY in .env.",
            }
        endpoint = settings.hostasia_s3_endpoint
        bucket = settings.hostasia_s3_bucket
        region = settings.hostasia_s3_region
        access_key = settings.hostasia_s3_access_key
        secret_key = settings.hostasia_s3_secret_key
        secure_default = True
    else:
        if not settings.minio_endpoint.strip():
            return {"provider": "minio", "ok": False, "detail": "SATTVA_MINIO_ENDPOINT is not set."}
        endpoint = settings.minio_endpoint
        bucket = settings.minio_bucket
        region = "us-east-1"
        access_key = settings.minio_access_key
        secret_key = settings.minio_secret_key
        secure_default = settings.minio_secure

    scheme, host = _parse_endpoint(endpoint, secure_default=secure_default)
    path = f"/{bucket}"
    url = f"{scheme}://{host}{path}"
    empty_hash = hashlib.sha256(b"").hexdigest()
    headers = _sign_s3_v4("HEAD", host, path, empty_hash, access_key, secret_key, region=region)
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.head(url, headers=headers)
        return {
            "provider": provider,
            "ok": resp.status_code in {200, 204},
            "status_code": resp.status_code,
            "endpoint": url,
            "detail": "Connected to bucket." if resp.status_code in {200, 204} else f"HTTP {resp.status_code}",
        }
    except Exception as exc:
        return {"provider": provider, "ok": False, "endpoint": url, "detail": str(exc)}


def resolve_s3_object_key(raw_url: str | None, settings: SattvaSettings) -> str | None:
    """If raw_url points to our private HostAsia S3 bucket, return its object key."""
    if not raw_url:
        return None
    cleaned = raw_url.strip()
    if cleaned.startswith("/api/v1/media/"):
        return cleaned.removeprefix("/api/v1/media/").lstrip("/")
    scheme, host = _parse_endpoint(settings.hostasia_s3_endpoint, secure_default=True)
    prefix = f"{scheme}://{host}/{settings.hostasia_s3_bucket}/"
    if cleaned.startswith(prefix):
        return cleaned[len(prefix) :].lstrip("/")
    return None


def to_playable_media_url(raw_url: str | None, settings: SattvaSettings) -> str | None:
    """Convert private HostAsia S3 URLs to our SigV4-signed /api/v1/media proxy path."""
    if not raw_url:
        return None
    key = resolve_s3_object_key(raw_url, settings)
    if key:
        return f"/api/v1/media/{key}"
    return raw_url


async def fetch_s3_object_bytes(
    object_key: str,
    settings: SattvaSettings,
    range_header: str | None = None,
) -> tuple[int, dict[str, str], bytes]:
    """Fetch an object (or byte range) from private HostAsia S3 using SigV4."""
    clean_key = object_key.lstrip("/")
    scheme, host = _parse_endpoint(settings.hostasia_s3_endpoint, secure_default=True)
    path = f"/{settings.hostasia_s3_bucket}/{clean_key}"
    url = f"{scheme}://{host}{path}"
    empty_hash = hashlib.sha256(b"").hexdigest()
    headers = _sign_s3_v4(
        "GET",
        host,
        path,
        empty_hash,
        settings.hostasia_s3_access_key,
        settings.hostasia_s3_secret_key,
        region=settings.hostasia_s3_region,
    )
    if range_header:
        headers["Range"] = range_header
    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.get(url, headers=headers)
    out_headers: dict[str, str] = {}
    for h in ("content-type", "content-length", "content-range", "accept-ranges", "etag"):
        val = resp.headers.get(h)
        if val:
            out_headers[h] = val
    return resp.status_code, out_headers, resp.content


async def store_media_object(
    filename: str,
    raw_bytes: bytes,
    content_type: str,
    settings: SattvaSettings,
    storage_target: str = "auto",
) -> dict[str, Any]:
    """Store media bytes in HostAsia S3, MinIO, or local /uploads/media."""
    target = (storage_target or settings.storage_default_target or "auto").lower()

    if target in {"auto", "hostasia"} and settings.hostasia_s3_access_key and settings.hostasia_s3_secret_key:
        try:
            url = await _put_s3_object(
                endpoint=settings.hostasia_s3_endpoint,
                bucket=settings.hostasia_s3_bucket,
                region=settings.hostasia_s3_region,
                access_key=settings.hostasia_s3_access_key,
                secret_key=settings.hostasia_s3_secret_key,
                filename=filename,
                raw_bytes=raw_bytes,
                content_type=content_type,
                secure_default=True,
            )
            return {"backend": "hostasia", "url": url}
        except Exception as exc:
            if target == "hostasia":
                raise RuntimeError(f"HostAsia S3 upload failed: {exc}") from exc
    elif target == "hostasia":
        raise RuntimeError(
            "HostAsia S3 credentials are not configured (SATTVA_HOSTASIA_S3_ACCESS_KEY / SECRET_KEY)."
        )

    if target in {"auto", "minio"} and settings.minio_endpoint.strip():
        try:
            url = await _put_s3_object(
                endpoint=settings.minio_endpoint,
                bucket=settings.minio_bucket,
                region="us-east-1",
                access_key=settings.minio_access_key,
                secret_key=settings.minio_secret_key,
                filename=filename,
                raw_bytes=raw_bytes,
                content_type=content_type,
                secure_default=settings.minio_secure,
            )
            return {"backend": "minio", "url": url}
        except Exception as exc:
            if target == "minio":
                raise RuntimeError(f"MinIO upload failed: {exc}") from exc
    elif target == "minio":
        raise RuntimeError("MinIO endpoint is not configured (SATTVA_MINIO_ENDPOINT).")

    dest = UPLOAD_MEDIA_DIR / filename
    dest.write_bytes(raw_bytes)
    return {"backend": "local", "url": f"/uploads/media/{filename}"}
