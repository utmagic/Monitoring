from datetime import datetime, timedelta
from typing import Tuple, List
import pandas as pd
from ..database import CommonDataService
from ..config import settings, ng_groups
from ..models.schemas import (
    MonitoringDashboard,
    ProductionMetrics,
    NGRankingItem,
    NGHistoryItem
)
from .cache import dashboard_cache


class DashboardMonitoringService:
    """대시보드 모니터링 서비스 (캐싱 지원)"""

    def __init__(self):
        self.db_service = CommonDataService()
        self.cache = dashboard_cache

    def get_time_range(self, manual_from: str = None, manual_to: str = None) -> Tuple[str, str]:
        """검색 시간 범위 계산"""
        if manual_from and manual_to:
            return manual_from, manual_to

        curr_time = datetime.now()
        str_curr_time = curr_time.strftime('%Y-%m-%d %H:%M')

        if curr_time.hour < 7:
            from_time = curr_time - timedelta(days=1)
        else:
            from_time = curr_time

        str_from_time = from_time.strftime('%Y-%m-%d 07:00:00')

        return str_from_time, str_curr_time

    def get_product_recipe_list(
        self,
        from_time: str = None,
        to_time: str = None
    ) -> List[dict]:
        """제품코드/Recipe 목록 조회"""
        # 시간 범위 계산
        str_from_time, str_curr_time = self.get_time_range(from_time, to_time)

        # DB에서 제품코드/Recipe 목록 조회
        return self.db_service.get_product_recipe_list(str_from_time, str_curr_time)

    def get_dashboard_data(
        self,
        from_time: str = None,
        to_time: str = None,
        product_code: str = None,
        recipe: str = None
    ) -> MonitoringDashboard:
        """대시보드 전체 데이터 조회 (캐싱 적용)"""

        # 시간 범위 계산
        str_from_time, str_curr_time = self.get_time_range(from_time, to_time)

        # 캐시 키 생성
        cache_key = self.cache._generate_key(
            'dashboard',
            from_time=str_from_time,
            to_time=str_curr_time,
            product_code=product_code or '',
            recipe=recipe or ''
        )

        # 캐시 확인
        cached_data = self.cache.get(cache_key)
        if cached_data is not None:
            print("[대시보드] 캐시된 데이터 반환")
            return cached_data

        print("[대시보드] 새로운 데이터 조회 시작")

        # 생산 데이터 조회
        df_product, product_codes, recipes, total_qty_dict = self.db_service.get_daily_product_data(
            str_from_time,
            str_curr_time
        )

        # 단일 제품코드/Recipe 선택
        selected_product_code = ''
        selected_recipe = ''
        total_qty = 0

        if len(df_product) > 0:
            # 사용자가 지정한 제품코드/Recipe가 있으면 사용, 없으면 최근 데이터 선택
            if product_code and recipe:
                selected_product_code = product_code
                selected_recipe = recipe
            else:
                # 가장 최근 발생 시간을 가진 제품/레시피 선택
                time_column = '최근 발생 시간' if '최근 발생 시간' in df_product.columns else '최근 발생 시간(각선투입시간)'
                df_sorted = df_product.sort_values(by=time_column, ascending=False)
                selected_product_code = df_sorted['제품코드'].iloc[0]
                selected_recipe = df_sorted['Recipe'].iloc[0]

            # 선택된 제품/레시피로 필터링
            df_product = df_product[
                (df_product['제품코드'] == selected_product_code) &
                (df_product['Recipe'] == selected_recipe)
            ]

            total_qty = total_qty_dict.get(f"{selected_product_code}|{selected_recipe}", 0)
            product_codes = [selected_product_code]
            recipes = [selected_recipe]

        # 예외 리스트 분리
        df_exception = df_product[
            df_product['NG위치'].isin(ng_groups.EXCEPTION_LIST)
        ]

        df_product_filtered = df_product[
            ~df_product['NG위치'].isin(ng_groups.EXCEPTION_LIST)
        ]

        # PCB 조립 NG 분리
        df_pcb = df_product_filtered[
            df_product_filtered['NG위치'].isin(ng_groups.PCB_LIST)
        ]
        df_except_pcb = df_product_filtered[
            ~df_product_filtered['NG위치'].isin(ng_groups.PCB_LIST)
        ]

        # NG 이력 조회 (평균 주기 계산을 위해 먼저 조회)
        df_ng_history = self.db_service.get_ng_history(
            str_from_time,
            str_curr_time,
            product_codes,
            recipes
        )

        # NG위치별 평균 주기 계산
        ng_avg_cycle_map = {}
        if not df_ng_history.empty and 'NG위치' in df_ng_history.columns and 'NG그룹별_평균발생주기(분)' in df_ng_history.columns:
            for ng_name in df_ng_history['NG위치'].unique():
                df_ng_group = df_ng_history[df_ng_history['NG위치'] == ng_name]
                avg_cycle = df_ng_group['NG그룹별_평균발생주기(분)'].iloc[0] if len(df_ng_group) > 0 else None
                if pd.notna(avg_cycle):
                    ng_avg_cycle_map[ng_name] = round(float(avg_cycle), 2)

        # NG 순위 계산 (PCB를 제외한 일일 NG 발생)
        df_ng = df_except_pcb[df_except_pcb['NG위치'] != '']
        total_ng_count = df_ng['NG수량'].sum()

        ng_ranking = []
        for _, row in df_ng.iterrows():
            ratio = (row['NG수량'] / total_ng_count * 100) if total_ng_count > 0 else 0
            ng_name = row['NG위치']
            ng_ranking.append(NGRankingItem(
                ng_name=ng_name,
                ng_count=int(row['NG수량']),
                ratio=round(ratio, 1),
                avg_cycle_minutes=ng_avg_cycle_map.get(ng_name),
                ng_category=ng_groups.get_ng_group_name(ng_name),
                background_color=ng_groups.get_ng_group_color(ng_name, settings)
            ))

        # 생산 지표 계산
        total_count = total_qty 
        ng_count = df_ng['NG수량'].sum()
        ok_count = total_count - df_product['NG수량'].sum() + df_pcb['NG수량'].sum() 
        ok_ratio = (ok_count / total_count * 100) if total_count > 0 else 0

        metrics = ProductionMetrics(
            ok_count=int(ok_count),
            ng_count=int(ng_count),
            ok_ratio=round(ok_ratio, 1),
            total_count=int(total_count)
        )

        # PCB NG 리스트
        pcb_ng_list = [
            NGRankingItem(
                ng_name=row['NG위치'],
                ng_count=int(row['NG수량']),
                avg_cycle_minutes=ng_avg_cycle_map.get(row['NG위치']),
                ng_category=ng_groups.get_ng_group_name(row['NG위치']),
                background_color=ng_groups.get_ng_group_color(row['NG위치'], settings)
            )
            for _, row in df_pcb.iterrows()
        ]
        pcb_ng_total = int(df_pcb['NG수량'].sum())

        # 예외 리스트
        exception_list = [
            NGRankingItem(
                ng_name=row['NG위치'],
                ng_count=int(row['NG수량']),
                avg_cycle_minutes=ng_avg_cycle_map.get(row['NG위치']),
                ng_category=ng_groups.get_ng_group_name(row['NG위치']),
                background_color=ng_groups.get_ng_group_color(row['NG위치'], settings)
            )
            for _, row in df_exception.iterrows()
        ]
        exception_total = int(df_exception['NG수량'].sum())

        # 알람 NG 리스트 계산
        alert_ng_list = self._calculate_alert_ng_list(
            df_ng_history,
            str_curr_time
        )

        # NG 이력 변환
        ng_history = self._convert_ng_history(df_ng_history, alert_ng_list)

        dashboard_data = MonitoringDashboard(
            current_time=str_curr_time,
            product_code=selected_product_code,
            recipe=selected_recipe,
            metrics=metrics,
            ng_ranking=ng_ranking,
            pcb_ng_list=pcb_ng_list,
            pcb_ng_total=pcb_ng_total,
            exception_list=exception_list,
            exception_total=exception_total,
            ng_history=ng_history,
            alert_ng_list=alert_ng_list
        )

        # 캐시에 저장 (60초 TTL)
        self.cache.set(cache_key, dashboard_data, ttl_seconds=60)

        return dashboard_data

    def _calculate_alert_ng_list(
        self,
        df_ng_history: pd.DataFrame,
        curr_time_str: str
    ) -> List[str]:
        """알람 NG 리스트 계산"""
        if df_ng_history.empty:
            return []

        try:
            curr_time = datetime.strptime(curr_time_str, '%Y-%m-%d %H:%M:%S')
        except ValueError:
            curr_time = datetime.strptime(curr_time_str, '%Y-%m-%d %H:%M')

        alert_window_time = curr_time - timedelta(
            minutes=settings.ALERT_WINDOW_SIZE_MIN
        )
        str_alert_window_time = alert_window_time.strftime('%Y-%m-%d %H:%M:%S')

        df_alert = df_ng_history[['NG위치', '발생(배출)시간']].copy()
        df_alert = df_alert[
            df_alert['발생(배출)시간'] > str_alert_window_time
        ]

        df_alert_count = df_alert.groupby(['NG위치']).count()
        df_alert_threshold = df_alert_count[
            df_alert_count['발생(배출)시간'] >= settings.ALERT_THRESHOLD
        ]

        return df_alert_threshold.index.tolist()

    def _convert_ng_history(
        self,
        df_ng_history: pd.DataFrame,
        alert_ng_list: List[str]
    ) -> List[NGHistoryItem]:
        """NG 이력 DataFrame을 NGHistoryItem 리스트로 변환"""
        ng_history = []

        for _, row in df_ng_history.iterrows():
            ng_name = row['NG위치']
            background_color = ng_groups.get_ng_group_color(ng_name, settings)
            is_alert = ng_name in alert_ng_list

            ng_history.append(NGHistoryItem(
                ng_category=str(row['NG구분']) if pd.notna(row['NG구분']) else "",
                ng_name=ng_name,
                occurrence_time=str(row['발생(배출)시간']),
                detonator_id=str(row['뇌관ID']) if pd.notna(row['뇌관ID']) else None,
                winding_unit_index=str(row['권취기/인텍스번호']) if pd.notna(row['권취기/인텍스번호']) else None,
                cavity=int(row['사출 CAVITY']) if pd.notna(row['사출 CAVITY']) else None,
                tray_info=str(row['트레이번호(각선조립/뇌관조립)']) if pd.notna(row['트레이번호(각선조립/뇌관조립)']) else None,
                avg_cycle_minutes=float(row['NG그룹별_평균발생주기(분)']) if pd.notna(row['NG그룹별_평균발생주기(분)']) else None,
                v_cid=str(row['v_cid']) if pd.notna(row['v_cid']) else None,
                qrcode=str(row['qrcode']) if pd.notna(row['qrcode']) else None,
                recipe_name=str(row['Recipe_Name']) if pd.notna(row['Recipe_Name']) else None,
                product_code=str(row['ProductCode']) if pd.notna(row['ProductCode']) else None,
                background_color=background_color,
                alert=is_alert
            ))

        return ng_history
