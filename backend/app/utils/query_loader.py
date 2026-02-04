from pathlib import Path
from ..config.settings import settings


class QueryLoader:
    """SQL 쿼리 파일 로더"""

    def __init__(self):
        self.db_type = settings.DB_TYPE.lower()
        self.base_path = Path(__file__).parent.parent / "sql_queries" / self.db_type

    def load_query(self, query_name: str) -> str:
        """
        SQL 쿼리 파일 로드

        Args:
            query_name: 쿼리 파일명 (확장자 제외)

        Returns:
            쿼리 문자열
        """
        query_file = self.base_path / f"{query_name}.sql"

        if not query_file.exists():
            raise FileNotFoundError(
                f"Query file not found: {query_file}\n"
                f"DB Type: {self.db_type}\n"
                f"Available DB types: databricks, mssql"
            )

        with open(query_file, "r", encoding="utf-8") as f:
            query = f.read()

        return query

    def load_and_format(self, query_name: str, **params) -> str:
        """
        SQL 쿼리 파일 로드 및 파라미터 치환

        Args:
            query_name: 쿼리 파일명 (확장자 제외)
            **params: 치환할 파라미터들

        Returns:
            파라미터가 치환된 쿼리 문자열
        """
        query = self.load_query(query_name)
        return query.format(**params)


# 싱글톤 인스턴스
query_loader = QueryLoader()
