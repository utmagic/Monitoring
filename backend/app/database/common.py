import pandas as pd
import time
from .connection import db_connection
from ..utils.query_loader import query_loader
from ..config.settings import settings


class CommonDataService:
    """
    공통 데이터베이스 서비스
    싱글톤 연결을 사용하여 성능 개선
    Databricks 및 MS SQL 지원
    """

    def __init__(self):
        self.db_connection = db_connection
        self.db_type = settings.DB_TYPE.lower()

    def _execute_query(self, query: str) -> pd.DataFrame:
        """
        DB 타입에 따라 쿼리 실행 및 DataFrame 반환
        """
        connection = self.db_connection.get_connection()

        if self.db_type == "databricks":
            with connection.cursor() as cursor:
                cursor.execute(query)
                df = cursor.fetchall_arrow().to_pandas()
        elif self.db_type == "mssql":
            df = pd.read_sql(query, connection)
        else:
            raise ValueError(f"Unsupported DB_TYPE: {self.db_type}")

        return df

    def get_daily_product_data(
        self,
        from_time: str,
        to_time: str
    ):
        """
        당일 제품별 NG 데이터 조회 (모든 제품코드/Recipe 조합)
        생산량(TotalQty) 포함

        Returns:
            (DataFrame, product_codes, recipes, total_qty_dict)
            - DataFrame: NG 데이터
            - product_codes: 제품코드 리스트
            - recipes: Recipe 리스트
            - total_qty_dict: 제품코드/Recipe별 총 생산량 딕셔너리
        """
        connection = self.db_connection.get_connection()

        query = query_loader.load_and_format(
            "get_daily_product_data_with_production",
            from_time=from_time,
            to_time=to_time
        )

        columns = ['제품코드', 'Recipe', 'NG위치', 'TotalQty', 'NG수량', '최근 발생 시간']
        df_result = pd.DataFrame(columns=columns)
        product_codes = []
        recipes = []
        total_qty_dict = {}

        try:
            print("\n" + "=" * 60)
            print("[쿼리 실행 시작] get_daily_product_data")
            print(f"조회 기간: {from_time} ~ {to_time}")
            print("[쿼리 실행 중...]")

            result = self._execute_query(query)
            df_result = result[columns]

            print(f"[쿼리 결과] 총 {len(df_result)}개 행 조회됨")

            if len(df_result) > 0:
                # 제품코드/Recipe 조합별 요약 정보 출력
                unique_combinations = df_result.groupby(['제품코드', 'Recipe']).agg({
                    'NG수량': 'sum',
                    'TotalQty': 'first'
                }).reset_index()

                print(f"\n발견된 제품코드/Recipe 조합: {len(unique_combinations)}개")
                for _, row in unique_combinations.iterrows():
                    print(f"  - {row['제품코드']} / {row['Recipe']} (TotalQty: {row['TotalQty']}, NG: {row['NG수량']})")

                # 제품코드와 Recipe 리스트 추출
                product_codes = df_result['제품코드'].unique().tolist()
                recipes = df_result['Recipe'].unique().tolist()

                # 제품코드/Recipe별 총 생산 수량 계산
                for pc in product_codes:
                    for rec in recipes:
                        df_combo = df_result[
                            (df_result['제품코드'] == pc) &
                            (df_result['Recipe'] == rec)
                        ]
                        if len(df_combo) > 0:
                            key = f"{pc}|{rec}"
                            total_qty_dict[key] = df_combo['TotalQty'].iloc[0] if 'TotalQty' in df_combo.columns else 0
            else:
                print("[경고] 조회된 데이터가 없습니다")

            print("=" * 60 + "\n")

        except Exception as ex:
            print("\n" + "=" * 60)
            print(f"[쿼리 실행 오류] {type(ex).__name__}: {ex}")
            print("=" * 60 + "\n")
            time.sleep(10)

        return df_result, product_codes, recipes, total_qty_dict

    def get_product_recipe_list(
        self,
        from_time: str,
        to_time: str
    ) -> list:
        """
        조회 기간 내 제품코드/Recipe 목록 조회

        Returns:
            [{"product_code": str, "recipe": str, "total_qty": int}, ...]
        """
        connection = self.db_connection.get_connection()

        query = query_loader.load_and_format(
            "get_product_recipe_list",
            from_time=from_time,
            to_time=to_time
        )

        result_list = []

        try:
            print("\n" + "=" * 60)
            print("[쿼리 실행 시작] get_product_recipe_list")
            print(f"조회 기간: {from_time} ~ {to_time}")
            print("[쿼리 실행 중...]")

            result = self._execute_query(query)

            print(f"[쿼리 결과] 총 {len(result)}개 제품코드/Recipe 조합 발견")

            col_product = result.columns[0]  # 제품코드
            col_recipe = result.columns[1]   # Recipe
            col_qty = result.columns[2]       # 총수량

            for _, row in result.iterrows():
                result_list.append({
                    "product_code": str(row[col_product]),
                    "recipe": str(row[col_recipe]),
                    "total_qty": int(row[col_qty])
                })

            if len(result_list) > 0:
                print(f"\n제품코드/Recipe 목록:")
                for item in result_list:
                    print(f"  - {item['product_code']} / {item['recipe']} ({item['total_qty']}건)")

            print("=" * 60 + "\n")

        except Exception as ex:
            print("\n" + "=" * 60)
            print(f"[쿼리 실행 오류] {type(ex).__name__}: {ex}")
            print("=" * 60 + "\n")

        return result_list

    def get_ng_history(
        self,
        from_time: str,
        to_time: str,
        product_codes: list = None,
        recipes: list = None
    ) -> pd.DataFrame:
        """
        NG 이력 상세 조회 (평균 발생 주기 포함)

        Args:
            from_time: 조회 시작 시간
            to_time: 조회 종료 시간
            product_codes: 제품코드 리스트 (None이면 전체 조회)
            recipes: Recipe 리스트 (None이면 전체 조회)

        Returns:
            DataFrame: NG 이력 데이터
        """
        print("\n" + "=" * 60)
        print("[쿼리 실행 시작] get_ng_history")
        print(f"조회 기간: {from_time} ~ {to_time}")
        if product_codes:
            print(f"제품코드: {product_codes}")
        if recipes:
            print(f"Recipe: {recipes}")
        print("=" * 60)

        connection = self.db_connection.get_connection()

        query = query_loader.load_and_format(
            "get_ng_history_with_intervals",
            from_time=from_time,
            to_time=to_time
        )

        # 필터링 조건 추가
        filter_conditions = []
        if product_codes:
            product_codes_str = "', '".join(product_codes)
            filter_conditions.append(f"t.ProductCode IN ('{product_codes_str}')")
        if recipes:
            recipes_str = "', '".join(recipes)
            filter_conditions.append(f"t.Recipe_Name IN ('{recipes_str}')")

        if filter_conditions:
            query += "\n            WHERE " + " AND ".join(filter_conditions)

        query += "\n        ORDER BY t.PopupTime DESC"

        df_ng_history = pd.DataFrame()

        try:
            print("[쿼리 실행 중...]")
            df_ng_history = self._fetch_ng_history(query, connection)
            print(f"[쿼리 결과] 총 {len(df_ng_history)}개 행 조회됨")
            if len(df_ng_history) == 0:
                print("[경고] 조회된 NG 이력 데이터가 없습니다")
            print("=" * 60 + "\n")
        except Exception as ex:
            print(f"\n[쿼리 실행 오류] {type(ex).__name__}: {ex}")
            print("[재시도] 10초 후 다시 시도합니다...")
            time.sleep(10)
            print("[쿼리 재실행 중...]")
            df_ng_history = self._fetch_ng_history(query, connection)
            print(f"[재시도 결과] 총 {len(df_ng_history)}개 행 조회됨")
            print("=" * 60 + "\n")

        return df_ng_history

    def _fetch_ng_history(self, query: str, connection) -> pd.DataFrame:
        """NG 히스토리 DataFrame 변환"""
        df_ng_history = self._execute_query(query)

        # NG구분 컬럼 추가 (빈 문자열)
        df_ng_history['NG구분'] = ""

        # 컬럼 재구성 - 새 SQL 쿼리 결과에 맞게
        df_ng_history = df_ng_history[[
            'NG구분', 'NG위치', '발생(배출)시간', '뇌관ID',
            '권취기/인텍스번호', '사출 CAVITY', '트레이번호(각선조립/뇌관조립)',
            'NG그룹별_평균발생주기(분)','v_cid', 'qrcode', 'Recipe_Name', 'ProductCode' 
        ]]
        df_ng_history = df_ng_history.reset_index(drop=True)

        return df_ng_history

    def get_bucket_error(
        self,
        to_time: str
    ):
        """
        박스 수량 불일치 데이터 조회

        Returns:
            df_bucket_error
        """
        connection = self.db_connection.get_connection()

        query = query_loader.load_and_format(
            "get_bucket_error",
            to_time=to_time
        )

        # 필터링 조건 추가

        columns = ['BDATE', "PalletteLotID", 'BoxLotID', 'QRCodeCnt',
                   'MasterQty']
        df_bucket_error = pd.DataFrame(columns=columns)

        try:
            print("\n" + "=" * 60)
            print("[쿼리 실행 시작] get_bucket_error")
            print(f"조회 기간:~ {to_time}")

            df_bucket_error = self._fetch_bucket_error(query, connection)
            print(f"[쿼리 결과] 총 {len(df_bucket_error)}개 행 조회됨")
            print("=" * 60 + "\n")
        except Exception as ex:
            print(f"\n[쿼리 실행 오류] {type(ex).__name__}: {ex}")
            print("[재시도] 10초 후 다시 시도합니다...")
            time.sleep(10)
            df_bucket_error = self._fetch_bucket_error(query, connection)
            print(f"[재시도 결과] 총 {len(df_bucket_error)}개 행 조회됨")
            print("=" * 60 + "\n")


        return df_bucket_error

    def _fetch_bucket_error(self, query: str, connection) -> pd.DataFrame:
        """박스 수량 불일치 DataFrame 변환"""
        df_bucket_error = self._execute_query(query)

        df_bucket_error = df_bucket_error[['박스일자', '팔레트번호', '박스번호',
                                        '포장수량', '계획수량']]
        df_bucket_error = df_bucket_error.reset_index(drop=True)
        return df_bucket_error

    def get_communication_errors(
        self,
        from_time: str,
        to_time: str
    ) -> pd.DataFrame:
        """
        통신 이상 데이터 조회 (QR/QR ACK 불일치 및 통신 오류)

        Args:
            from_time: 조회 시작 시간 (YYYY-MM-DD HH:MM:SS)
            to_time: 조회 종료 시간 (YYYY-MM-DD HH:MM:SS)

        Returns:
            DataFrame: 통신 이상 데이터 (발생일시, 팔레트ID, 박스ID, DOAVISION_QR, DOAVISION_QRACK)
        """
        print("\n" + "=" * 60)
        print("[쿼리 실행 시작] get_communication_errors")
        print(f"조회 기간: {from_time} ~ {to_time}")
        print("=" * 60)

        query = query_loader.load_and_format(
            "get_communication_errors",
            from_time=from_time,
            to_time=to_time
        )

        df_result = pd.DataFrame()

        try:
            print("[쿼리 실행 중...]")
            df_result = self._execute_query(query)

            print(f"[쿼리 결과] 총 {len(df_result)}건 조회됨")

            if len(df_result) == 0:
                print("[경고] 조회된 통신 이상 데이터가 없습니다")

            print("=" * 60 + "\n")

        except Exception as ex:
            print(f"\n[쿼리 실행 오류] {type(ex).__name__}: {ex}")
            print("[재시도] 10초 후 다시 시도합니다...")
            time.sleep(10)
            print("[쿼리 재실행 중...]")
            df_result = self._execute_query(query)
            print(f"[재시도 결과] 총 {len(df_result)}건 조회됨")
            print("=" * 60 + "\n")

        return df_result

    def get_hourly_ng_stats(
        self,
        from_time: str,
        to_time: str,
        product_code: str = None,
        recipe: str = None
    ) -> pd.DataFrame:
        """
        시간대별 NG 발생 통계 조회 (상위 5개 NG위치, 지그별 분리)

        Args:
            from_time: 조회 시작 시간 (YYYY-MM-DD HH:MM:SS)
            to_time: 조회 종료 시간 (YYYY-MM-DD HH:MM:SS)
            product_code: 제품코드 (선택)
            recipe: Recipe (선택)

        Returns:
            DataFrame: 시간대별 NG 통계 (hour_time, ng_position, jig_number, ng_count)
        """
        print("\n" + "=" * 60)
        print("[쿼리 실행 시작] get_hourly_ng_stats")
        print(f"조회 기간: {from_time} ~ {to_time}")
        if product_code:
            print(f"제품코드: {product_code}")
        if recipe:
            print(f"Recipe: {recipe}")
        print("=" * 60)

        # 필터 조건 생성
        product_code_filter = f"AND hfri.ProductCode = '{product_code}'" if product_code else ""
        recipe_filter = f"AND hfri.Recipe_Name = '{recipe}'" if recipe else ""

        query = query_loader.load_and_format(
            "get_hourly_ng_stats",
            from_time=from_time,
            to_time=to_time,
            product_code_filter=product_code_filter,
            recipe_filter=recipe_filter
        )
        
        df_result = pd.DataFrame()

        try:
            print("[쿼리 실행 중...]")
            df_result = self._execute_query(query)

            print(f"[쿼리 결과] 총 {len(df_result)}건 조회됨")

            if len(df_result) == 0:
                print("[경고] 조회된 시간대별 NG 통계 데이터가 없습니다")

            print("=" * 60 + "\n")

        except Exception as ex:
            print(f"\n[쿼리 실행 오류] {type(ex).__name__}: {ex}")
            print("=" * 60 + "\n")

        return df_result

