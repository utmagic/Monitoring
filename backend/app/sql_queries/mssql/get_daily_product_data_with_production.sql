WITH
MasterInfo AS (
    SELECT
        hfri.SysID AS RecipeID,
        hfri.ProductCode,
        hfri.Recipe_Name
    FROM h_ft_recipe_info hfri
),

-- 1. 전체 양품 수량 집계 (ProductCode, RecipeID 별)
TotalProduction AS (
    SELECT
        ProductCode,
        RecipeID,
        COUNT(*) AS TotalQty
    FROM h_st_qrcode_info
    WHERE CompleteTime BETWEEN TRY_CAST('{from_time}' AS DATETIME) AND TRY_CAST('{to_time}' AS DATETIME)
    AND v_cid != ''
    GROUP BY ProductCode, RecipeID
),

-- 2. 기존 불량 데이터 통합 로직
CombinedNGData AS (
    SELECT
        hsqi.ProductCode,
        hsqi.RecipeID,
        CAST(hsqi.NGCODE AS NVARCHAR(50)) AS NGCode,
        hsqi.PopupTime
    FROM h_st_qrcode_info hsqi
    WHERE hsqi.CompleteTime BETWEEN TRY_CAST('{from_time}' AS DATETIME) AND TRY_CAST('{to_time}' AS DATETIME)
        AND hsqi.v_cid != ''
        AND hsqi.NGCode != 0
    UNION ALL
    SELECT
        NULL AS ProductCode,
        pcb.RecipeID,
        CAST(pcb.NG_CODE AS NVARCHAR(50)) AS NGCode,
        pcb.MSGTIME AS PopupTime
    FROM h_rt_doa_pcb_soldering_check pcb
    WHERE pcb.NG_CODE != 0
        AND pcb.DelFlag = 'N'
        AND NOT (pcb.ProdAreaID = '4353' AND pcb.NG_CODE = '2260')
        AND pcb.msgtime BETWEEN '{from_time}' AND '{to_time}'
)

-- 3. 최종 메인 쿼리
SELECT
    COALESCE(C.ProductCode, M.ProductCode) AS [제품코드],
    M.Recipe_Name AS Recipe,
    COALESCE(N.NGName, C.NGCode) AS [NG위치],
    TP.TotalQty AS TotalQty,
    COUNT(*) AS [NG수량],
    MAX(C.PopupTime) AS [최근 발생 시간]
FROM CombinedNGData C
LEFT JOIN MasterInfo M ON C.RecipeID = M.RecipeID
LEFT JOIN h_ft_ng_info N ON C.NGCode = N.NgCode
-- 생산량 테이블과 조인 (제품코드와 레시피 기준)
LEFT JOIN TotalProduction TP ON COALESCE(C.ProductCode, M.ProductCode) = TP.ProductCode
                            AND C.RecipeID = TP.RecipeID
GROUP BY COALESCE(C.ProductCode, M.ProductCode), M.Recipe_Name, COALESCE(N.NGName, C.NGCode), TP.TotalQty
ORDER BY [NG수량] DESC
