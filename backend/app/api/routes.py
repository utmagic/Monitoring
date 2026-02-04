from fastapi import APIRouter, Query, Depends
from typing import Optional
from ..monitoring import DashboardMonitoringService
from ..models.schemas import MonitoringDashboard
from ..database.connection import db_connection
from ..database import CommonDataService
from ..auth.dependencies import get_current_user
from datetime import datetime, timedelta
import pandas as pd

router = APIRouter()
monitoring_service = DashboardMonitoringService()
db_service = CommonDataService()


@router.get("/product-recipes")
async def get_product_recipes(
    from_time: Optional[str] = Query(None, description="시작 시간 (YYYY-MM-DD HH:MM:SS)"),
    to_time: Optional[str] = Query(None, description="종료 시간 (YYYY-MM-DD HH:MM:SS)"),
    current_user: dict = Depends(get_current_user)
):
    """
    조회 기간 내 제품코드/Recipe 목록 조회

    - **from_time**: 조회 시작 시간 (미지정시 당일 07:00부터)
    - **to_time**: 조회 종료 시간 (미지정시 현재 시간까지)

    Returns:
        [{"product_code": str, "recipe": str, "total_qty": int}, ...]
    """
    product_recipes = monitoring_service.get_product_recipe_list(from_time, to_time)
    return {"items": product_recipes}


@router.get("/dashboard", response_model=MonitoringDashboard)
async def get_dashboard(
    from_time: Optional[str] = Query(None, description="시작 시간 (YYYY-MM-DD HH:MM:SS)"),
    to_time: Optional[str] = Query(None, description="종료 시간 (YYYY-MM-DD HH:MM:SS)"),
    product_code: Optional[str] = Query(None, description="제품코드 (미지정시 자동 선택)"),
    recipe: Optional[str] = Query(None, description="Recipe (미지정시 자동 선택)"),
    current_user: dict = Depends(get_current_user)
):
    """
    모니터링 대시보드 데이터 조회

    - **from_time**: 조회 시작 시간 (미지정시 당일 07:00부터)
    - **to_time**: 조회 종료 시간 (미지정시 현재 시간까지)
    - **product_code**: 제품코드 (미지정시 자동 선택)
    - **recipe**: Recipe (미지정시 자동 선택)
    """
    dashboard_data = monitoring_service.get_dashboard_data(from_time, to_time, product_code, recipe)
    return dashboard_data


@router.get("/packaging/bucket-error")
async def get_bucket_error(
    from_time: Optional[str] = Query(None, description="시작 시간 (YYYY-MM-DD HH:MM:SS)"),
    to_time: Optional[str] = Query(None, description="종료 시간 (YYYY-MM-DD HH:MM:SS)"),
    product_code: Optional[str] = Query('', description="제품코드"),
    recipe: Optional[str] = Query('', description="Recipe"),
    current_user: dict = Depends(get_current_user)
):
    """
    박스 수량 불일치 및 통신 에러 이력 조회

    - **from_time**: 조회 시작 시간 (미지정시 최근 3일)
    - **to_time**: 조회 종료 시간 (미지정시 현재 시간)
    - **product_code**: 제품코드 필터
    - **recipe**: Recipe 필터
    """
    # 시간 범위 기본값 설정 (최근 3일)
    if not to_time:
        to_time = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    if not from_time:
        from_dt = datetime.now() - timedelta(days=3)
        from_time = from_dt.strftime('%Y-%m-%d %H:%M:%S')

    # 박스 수량 불일치 데이터 조회
    df_bucket_error = db_service.get_bucket_error(to_time)

    # DataFrame을 딕셔너리 리스트로 변환
    bucket_data = df_bucket_error.to_dict('records') if len(df_bucket_error) > 0 else []

    # 키 이름을 변환
    def convert_keys(data):
        key_mapping = {
            '박스일자': 'BDATE',
            '팔레트번호': 'PalletteLotID',
            '박스번호': 'BoxLotID',
            '포장수량': 'QRCodeCnt',
            '계획수량': 'MasterQty'
        }
        return [
            {key_mapping.get(k, k): v for k, v in record.items()}
            for record in data
        ]

    # 통신 에러 데이터 조회
    df_comm_errors = db_service.get_communication_errors(
        from_time,
        to_time
    )

    # 통신 에러 데이터를 딕셔너리 리스트로 변환
    communication_errors = df_comm_errors.to_dict('records') if len(df_comm_errors) > 0 else []

    # NG 이력 데이터 조회 (트레이별 불량 현황 계산용)
    df_ng_history = db_service.get_ng_history(
        from_time,
        to_time,
        product_codes=None,
        recipes=None
    )

    # 트레이별 불량 현황 계산
    tray_defect_stats = []
    if len(df_ng_history) > 0 and '트레이번호(각선조립/뇌관조립)' in df_ng_history.columns:
        # 트레이번호 파싱: "21A-02-1 / 21B-26-1" -> ["21A-02-1", "21B-26-1"]로 분리
        def parse_tray_numbers(tray_str):
            if pd.isna(tray_str) or str(tray_str).strip() == '':
                return []
            parts = str(tray_str).split('/')
            # 각 부분을 trim하고 빈 문자열이 아닌 것만 반환
            return [p.strip() for p in parts if p.strip()]

        # 트레이번호를 리스트로 파싱
        df_ng_history['트레이번호_리스트'] = df_ng_history['트레이번호(각선조립/뇌관조립)'].apply(parse_tray_numbers)

        # 리스트를 개별 행으로 확장 (explode)
        df_expanded = df_ng_history.explode('트레이번호_리스트')

        # 빈 값 제거
        df_expanded = df_expanded[df_expanded['트레이번호_리스트'].notna() & (df_expanded['트레이번호_리스트'] != '')]

        # 트레이번호별 집계
        if len(df_expanded) > 0:
            tray_group = df_expanded.groupby('트레이번호_리스트').size().reset_index(name='불량수')

            # 불량수 기준으로 내림차순 정렬 후 상위 5개 추출
            top5_trays = tray_group.nlargest(5, '불량수')

            # 컬럼명 변경
            top5_trays = top5_trays.rename(columns={'트레이번호_리스트': '트레이번호_파싱'})

            tray_defect_stats = top5_trays.to_dict('records')

    return {
        "bucket_data": convert_keys(bucket_data),
        "communication_errors": communication_errors,
        "tray_defect_stats": tray_defect_stats
    }


@router.get("/packaging/hourly-ng-stats")
async def get_hourly_ng_stats(
    from_time: Optional[str] = Query(None, description="시작 시간 (YYYY-MM-DD HH:MM:SS)"),
    to_time: Optional[str] = Query(None, description="종료 시간 (YYYY-MM-DD HH:MM:SS)"),
    product_code: Optional[str] = Query(None, description="제품코드"),
    recipe: Optional[str] = Query(None, description="Recipe"),
    current_user: dict = Depends(get_current_user)
):
    """
    시간대별 불량 발생 현황 조회 (상위 5개 NG위치)

    - **from_time**: 조회 시작 시간
    - **to_time**: 조회 종료 시간
    - **product_code**: 제품코드 필터
    - **recipe**: Recipe 필터
    """
    # 시간 범위 기본값 설정
    if not to_time:
        to_time = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    if not from_time:
        from_dt = datetime.now() - timedelta(days=1)
        from_time = from_dt.strftime('%Y-%m-%d 07:00:00')

    # 시간대별 NG 통계 조회 (SQL에서 양품 수량 포함)
    df_hourly_stats = db_service.get_hourly_ng_stats(
        from_time,
        to_time,
        product_code,
        recipe
    )

    # DataFrame을 딕셔너리 리스트로 변환
    hourly_stats = df_hourly_stats.to_dict('records') if len(df_hourly_stats) > 0 else []

    # 데이터 구조 변환: 시간대별로 그룹화하고 NG위치별, 지그별로 정리
    time_grouped = {}
    ng_positions = []  # 순서를 유지하기 위해 list 사용
    ng_position_totals = {}  # NG위치별 총 합계 계산
    good_count_by_hour = {}  # 시간대별 양품 수량

    for record in hourly_stats:
        hour = record['hour_time']
        ng_pos = record.get('ng_position', '')
        jig1_count = record.get('jig1_count', 0)
        jig2_count = record.get('jig2_count', 0)
        ok_cnt = record.get('ok_cnt', 0)

        # NG 위치가 빈 값인 경우는 양품 카운트 행이므로 저장 후 스킵
        # None, NaN, 빈 문자열 모두 처리
        if ng_pos is None or (isinstance(ng_pos, float) and pd.isna(ng_pos)) or str(ng_pos).strip() == '':
            good_count_by_hour[hour] = ok_cnt
            continue

        # NG 위치 순서 유지 (중복 제거)
        if ng_pos not in ng_positions:
            ng_positions.append(ng_pos)
            ng_position_totals[ng_pos] = 0

        if hour not in time_grouped:
            time_grouped[hour] = {}
        if ng_pos not in time_grouped[hour]:
            time_grouped[hour][ng_pos] = {'1번': 0, '2번': 0, '합계': 0}

        time_grouped[hour][ng_pos]['1번'] = jig1_count
        time_grouped[hour][ng_pos]['2번'] = jig2_count
        time_grouped[hour][ng_pos]['합계'] = jig1_count + jig2_count

        # 전체 합계 누적
        ng_position_totals[ng_pos] += jig1_count + jig2_count

    # NG 위치를 총 불량 수량이 많은 순서대로 정렬
    ng_positions_sorted = sorted(ng_positions, key=lambda x: ng_position_totals[x], reverse=True)

    # 모든 시간대 수집 (NG 데이터가 있는 시간대 + 양품 데이터만 있는 시간대)
    all_hours = set(time_grouped.keys()) | set(good_count_by_hour.keys())

    # 시간대별 데이터 리스트 생성
    hourly_data = []
    for hour in sorted(all_hours):
        row = {'time': hour}
        for ng_pos in ng_positions_sorted:
            if hour in time_grouped and ng_pos in time_grouped[hour]:
                row[f"{ng_pos}_1번"] = time_grouped[hour][ng_pos]['1번']
                row[f"{ng_pos}_2번"] = time_grouped[hour][ng_pos]['2번']
                row[f"{ng_pos}_합계"] = time_grouped[hour][ng_pos]['합계']
            else:
                row[f"{ng_pos}_1번"] = 0
                row[f"{ng_pos}_2번"] = 0
                row[f"{ng_pos}_합계"] = 0

        # 양품수량 추가 (SQL에서 반환된 ok_cnt 사용)
        row['good_count'] = good_count_by_hour.get(hour, 0)

        hourly_data.append(row)

    return {
        "ng_positions": ng_positions_sorted,
        "hourly_data": hourly_data
    }


@router.get("/health")
async def health_check():
    """헬스 체크"""
    db_status = "connected" if db_connection.is_connected() else "disconnected"
    return {
        "status": "ok",
        "message": "Monitoring API is running",
        "database": db_status
    }
