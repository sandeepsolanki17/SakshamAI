from fastapi import APIRouter, Depends, Body, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.services.report_service import get_reports, generate_report, get_report

router = APIRouter(prefix="", tags=["reports"])

@router.get("/reports")
async def list_reports(db: AsyncSession = Depends(get_db)):
    return await get_reports(db)

@router.post("/reports/generate")
async def create_report(
    kind: str = Body(..., embed=True),
    title: str = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
):
    return await generate_report(db, kind, title)

@router.get("/reports/{id}")
async def get_report_detail(id: str, db: AsyncSession = Depends(get_db)):
    report = await get_report(db, id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    return report
