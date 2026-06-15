"""
app/services/storage_service.py
Cloudinary file storage — replaces local disk uploads and base64-in-DB.

Usage:
    from app.services.storage_service import upload_file_bytes, upload_base64

    url = await upload_file_bytes(file_bytes, folder="intara/products")
    url = await upload_base64(data_uri,       folder="intara/documents")
"""
import asyncio
import logging
from functools import lru_cache

import cloudinary
import cloudinary.uploader

from app.config import settings

logger = logging.getLogger(__name__)


@lru_cache()
def _configure():
    cloudinary.config(
        cloud_name = settings.CLOUDINARY_CLOUD_NAME,
        api_key    = settings.CLOUDINARY_API_KEY,
        api_secret = settings.CLOUDINARY_API_SECRET,
        secure     = True,
    )


async def upload_file_bytes(file_bytes: bytes, folder: str = "intara") -> str:
    """
    Upload raw bytes (from UploadFile.read()) to Cloudinary.
    Returns the public HTTPS URL.
    Works for images AND videos (resource_type="auto").
    """
    _configure()
    loop = asyncio.get_event_loop()
    result = await loop.run_in_executor(
        None,
        lambda: cloudinary.uploader.upload(
            file_bytes,
            folder=folder,
            resource_type="auto",   # handles image, video, pdf
            overwrite=False,
        ),
    )
    url = result.get("secure_url", "")
    logger.info(f"[Cloudinary] Uploaded file → {url}")
    return url


async def upload_base64(data_uri: str, folder: str = "intara/documents") -> str:
    """
    Upload a base64 data URI (e.g. "data:image/jpeg;base64,...")
    to Cloudinary. Returns the public HTTPS URL.
    Used for WhatsApp media (payment screenshots, passport photos, etc.)
    """
    _configure()
    loop = asyncio.get_event_loop()
    result = await loop.run_in_executor(
        None,
        lambda: cloudinary.uploader.upload(
            data_uri,
            folder=folder,
            resource_type="auto",
            overwrite=False,
        ),
    )
    url = result.get("secure_url", "")
    logger.info(f"[Cloudinary] Uploaded base64 → {url}")
    return url