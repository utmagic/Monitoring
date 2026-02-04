"""NG 그룹 설정"""

# PCB 조립
GROUP1 = [
    "PCB-점화옥 솔더링 비전검사",
    "저항검사",
    "수축튜브 길이검사",
    "S_PCB-점화옥 솔더링 비전검사",
    "S_수축튜브 길이검사",
    "S_PCB ALIGN",
    "S_저항검사",
    "PCB-점화옥솔더링",
    "S_PCB-점화옥솔더링",
    "S_점화옥공급"
]

# 각선권취
GROUP2 = [
    "권취길이불량",
    "S_권취INDEX",
    "S_권취이재로봇",
    "S_비닐INDEX",
    "S_수함정렬",
    "S_배출INDEX",
    "S_검사INDEX",
    "S_버퍼INDEX",
    "S_수축INDEX"
]

# 각선조립
GROUP3 = [
    "Plug검사_하부",
    "커넥터 각선삽입 검사",
    "S_제품 배출(각선조립)",
    "S_벤딩Tape #2",
    "M_V성형 버퍼",
    "M_V성형",
    "S_V성형",
    "S_V성형 버퍼",
    "S_벤딩Tape #1",
    "S_수축비닐검사",
    "각선조립NG 배출",
    "S_커넥터 외피탈피",
    "길이Tape",
    "S_Plug 내피탈피",
    "길이Tape 유무",
    "S_커넥터 각선삽입",
    "S_Plug검사_상부",
    "사출PASS",
    "S_각선정렬#3",
    "S_커넥터 본압",
    "S_각선조립NG 배출",
    "S_커넥터 정리",
    "M_수축비닐검사",
    "S_각선커팅",
    "S_커넥터 공급",
    "S_길이Tape 버퍼",
    "S_길이Tape 유무",
    "S_사출배출",
    "S_각선정렬#2",
    "M_사출공급",
    "M_Plug검사_하부",
    "S_Plug검사_하부",
    "M_사출배출",
    "M_사출공급 버퍼",
    "M_각선정렬#3",
    "M_커넥터 각선삽입",
    "S_Plug 외피탈피",
    "S_커넥터 각선삽입 검사",
    "S_사출공급 버퍼",
    "S_Plug검사 버퍼#1",
    "S_각선정렬#1",
    "V성형",
    "S_Plug검사 버퍼#2",
    "S_사출배출 TABLE",
    "M_각선정렬#2",
    "M_길이Tape 버퍼",
    "M_각선조립NG 배출",
    "M_벤딩Tape #2",
    "M_Plug 내피탈피",
    "M_길이Tape 유무",
    "M_벤딩Tape #1",
    "M_Plug검사_상부",
    "S_사출공급 TABLE",
    "S_사출배출 이재",
    "M_각선커팅",
    "S_사출공급",
    "S_사출PASS",
    "M_각선커팅버퍼",
    "M_Plug 외피탈피",
    "사출공급",
    "S_커넥터 CLOSE",
    "Plug검사_상부",
    "커넥터 공급",
    "Plug 내피탈피",
    "M_각선정렬#1",
    "S_각선커팅버퍼",
    "S_길이Tape",
    "M_길이Tape",
    "벤딩Tape #2"
]

# 공통
GROUP4 = [
    "S_HMI SCRAP",
    "S_공정컨베이어",
    "S_각선컨베이어"
]

# 뇌관조립
GROUP5 = [
    "각선솔더 ALIGN",
    "외경검사",
    "각선솔더링 비전검사",
    "각선솔더 온도",
    "통신#2_전류역방향",
    "통신#2_인가전압",
    "통신#1_인가전압",
    "통신#1_전류역방향",
    "레이저 출사중지",
    "통신#1_FCAP전압",
    "통신#2_FCAP전압",
    "원관 클림핑",
    "S_원관 클림핑",
    "S_각선솔더 ALIGN",
    "S_뇌관TRAY 배출",
    "S_원관 홀더삽입",
    "S_통신#1",
    "통신#1_저항LEVEL",
    "S_외경검사",
    "S_원관 홀더삽입_버퍼3",
    "S_원관 홀더삽입_버퍼4",
    "S_각선솔더링 비전검사_버퍼#1",
    "통신#1_FCAP방전전압",
    "S_통신#2",
    "S_통신검사_버퍼",
    "M_원관 클림핑",
    "S_원관삽입",
    "통신#2_전류정방향",
    "S_뇌관조립 BCR",
    "S_제품 배출 버퍼(각선조립)",
    "그리스재도포",
    "통신#2_FCAP방전전압",
    "밴딩테이프(뇌관조립)",
    "통신#2_저항LEVEL",
    "S_뇌관TRAY투입",
    "S_각선솔더링 비전검사_버퍼#2",
    "통신#2_뇌관ID",
    "통신#1_뇌관ID",
    "그리스 주입 누락",
    "M_원관 홀더삽입_버퍼4",
    "M_뇌관TRAY 배출",
    "M_통신검사_버퍼",
    "M_원관 클림핑_버퍼",
    "홀더삽입 누락",
    "통신#1_전류정방향",
    "원관삽입",
    "S_각선솔더_버퍼",
    "통신#2_PCB ID",
    "S_그리스 주입",
    "뇌관조립 BCR",
    "S_각선솔더링 비전검사",
    "S_원관 클림핑_버퍼",
    "M_각선솔더_버퍼",
    "S_각선솔더링검사_버퍼#2",
    "S_각선솔더링검사_버퍼#1",
    "통신검사 누락",
    "원관 홀더삽입",
    "M_각선솔더 ALIGN",
    "S_원관 홀더삽입_버퍼2"
]

# 수함포장
GROUP6 = [
    "최종육안검사 NG",
    "S_완제품배출이재",
    "S_수함버퍼",
    "S_수함로봇",
    "S_수함정렬이재",
    "S_수함정렬대기",
    "S_수함 전 BCR 에러"
]

# 생산 데이터에서 제외
EXCEPTION_LIST = [
    '융착부 폐기',
    'S_융착부 폐기',
    '샘플링-각선사출',
    '샘플링-PCB',
    '샘플링-원관제외',
    '샘플링-완제품',
    'PCB모듈Rework'
]

# PCB 조립 NG 목록
PCB_LIST = [
    '수축튜브 길이검사',
    '저항검사',
    'PCB-점화옥 솔더링 비전검사',
    'S_PCB ALIGN',
    'S_저항검사',
    'S_PCB-점화옥솔더링',
    'S_PCB-점화옥 솔더링 비전검사',
    'PCB-점화옥솔더링',
    'PCB ALIGN',
    '점화옥솔더 ALIGN',
    'S_점화옥공급',
    'S_수축튜브 길이검사'
]


def get_ng_group_name(ng_name: str) -> str:
    """NG 위치에 따른 그룹명 반환"""
    if ng_name in GROUP1:
        return "PCB 조립"
    elif ng_name in GROUP2:
        return "각선 권취"
    elif ng_name in GROUP3:
        return "각선 조립"
    elif ng_name in GROUP4:
        return "공통"
    elif ng_name in GROUP5:
        return "뇌관 조립"
    elif ng_name in GROUP6:
        return "수함 포장"
    else:
        return ""


def get_ng_group_color(ng_name: str, settings) -> str:
    """NG 위치에 따른 그룹 색상 반환"""
    if ng_name in GROUP1:
        return settings.GROUP_1_COLOR
    elif ng_name in GROUP2:
        return settings.GROUP_2_COLOR
    elif ng_name in GROUP3:
        return settings.GROUP_3_COLOR
    elif ng_name in GROUP4:
        return settings.GROUP_4_COLOR
    elif ng_name in GROUP5:
        return settings.GROUP_5_COLOR
    elif ng_name in GROUP6:
        return settings.GROUP_6_COLOR
    else:
        return settings.DEFAULT_COLOR


def get_communication_ng_codes() -> list:
    """통신 관련 NG 코드 목록 반환"""
    # GROUP5에서 통신 관련 NG 코드 필터링
    comm_ng_codes = [
        ng for ng in GROUP5
        if '통신' in ng or 'S_통신' in ng
    ]
    return comm_ng_codes
