import uuid
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.models import ReportCertificateModel

def utc_now():
    return datetime.now(timezone.utc)

async def get_reports(db: AsyncSession) -> List[Dict[str, Any]]:
    result = await db.execute(select(ReportCertificateModel).order_by(ReportCertificateModel.created_at.desc()))
    rows = result.scalars().all()
    if not rows:
        return [
            {
                "id": "SR-2291",
                "title": "Hormuz Situation Report",
                "kind": "situation",
                "status": "available",
                "createdAt": "2026-07-20T09:14:00Z",
                "sizeKb": 812,
            },
            {
                "id": "CERT-1180",
                "title": "Reserve Cover Certificate",
                "kind": "certificate",
                "status": "available",
                "createdAt": "2026-07-19T14:30:00Z",
                "sizeKb": 344,
            },
            {
                "id": "AUD-0442",
                "title": "Sourcing Decision Audit Trail",
                "kind": "audit",
                "status": "available",
                "createdAt": "2026-07-17T11:00:00Z",
                "sizeKb": 1290,
            },
        ]

    return [
        {
            "id": r.id,
            "title": r.title,
            "kind": r.kind,
            "status": r.status,
            "progress": r.progress,
            "createdAt": r.created_at.isoformat() if r.created_at else "",
            "sizeKb": r.size_kb,
        }
        for r in rows
    ]

async def generate_report(db: AsyncSession, kind: str, title: str) -> Dict[str, Any]:
    prefix_map = {"situation": "SR", "certificate": "CERT", "audit": "AUD"}
    prefix = prefix_map.get(kind, "REP")
    num = uuid.uuid4().hex[:4].upper()
    rep_id = f"{prefix}-{num}"

    row = ReportCertificateModel(
        id=rep_id,
        title=title,
        kind=kind,
        status="available",
        progress=100,
        sizeKb=450,
        created_at=utc_now(),
    )
    db.add(row)
    await db.commit()

    return {
        "id": row.id,
        "title": row.title,
        "kind": row.kind,
        "status": row.status,
        "progress": row.progress,
        "createdAt": row.created_at.isoformat(),
        "sizeKb": row.size_kb,
    }

async def get_report(db: AsyncSession, report_id: str) -> Optional[Dict[str, Any]]:
    reports = await get_reports(db)
    for r in reports:
        if r["id"] == report_id:
            return r
    return None
