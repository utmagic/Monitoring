WITH
MasterInfo AS (
    SELECT
        hfri.SysID AS RecipeID,
        hfri.ProductCode,
        hfri.Recipe_Name
    FROM dap_global.bronze_rdb.g_be21_h_ft_recipe_info hfri
),

-- 1. 전체 양품 수량 집계 (ProductCode, RecipeID 별)
TotalProduction AS (
    SELECT
        ProductCode,
        RecipeID,
        COUNT(*) AS TotalQty
    FROM dap_global.bronze_rdb.g_be21_h_st_qrcode_info
    WHERE CompleteTime BETWEEN try_cast('{from_time}' AS TIMESTAMP) AND try_cast('{to_time}' AS TIMESTAMP)
    AND v_cid != ''
    GROUP BY ProductCode, RecipeID
),

-- 2. 기존 불량 데이터 통합 로직
CombinedNGData AS (
    SELECT
        hsqi.ProductCode,
        hsqi.RecipeID,
        CAST(hsqi.NGCODE AS STRING) AS NGCode,
        hsqi.PopupTime
    FROM dap_global.bronze_rdb.g_be21_h_st_qrcode_info hsqi
    WHERE hsqi.CompleteTime BETWEEN try_cast('{from_time}' AS TIMESTAMP) AND try_cast('{to_time}' AS TIMESTAMP)
        AND hsqi.v_cid != ''
        AND hsqi.NGCode != 0
    UNION ALL
    SELECT
        NULL AS ProductCode,
        pcb.RecipeID,
        CAST(pcb.NG_CODE AS STRING) AS NGCode,
        pcb.MSGTIME AS PopupTime
    FROM dap_global.bronze_rdb.g_be21_h_rt_doa_pcb_soldering_check pcb
    WHERE pcb.NG_CODE != 0
        AND pcb.DelFlag = 'N'
        AND NOT (pcb.ProdAreaID = '4353' AND pcb.NG_CODE = '2260')
        AND pcb.msgtime BETWEEN '{from_time}' AND '{to_time}'
)

-- 3. 최종 메인 쿼리
SELECT
    COALESCE(C.ProductCode, M.ProductCode) AS `제품코드`,
    M.Recipe_Name AS Recipe,
    COALESCE(N.NGName, C.NGCode) AS `NG위치`,
    TP.TotalQty AS TotalQty,
    COUNT(*) AS `NG수량`,
    MAX(C.PopupTime) AS `최근 발생 시간`
FROM CombinedNGData C
LEFT JOIN MasterInfo M ON C.RecipeID = M.RecipeID
LEFT JOIN dap_global.bronze_rdb.g_be21_h_ft_ng_info N ON C.NGCode = N.NgCode
-- 생산량 테이블과 조인 (제품코드와 레시피 기준)
LEFT JOIN TotalProduction TP ON COALESCE(C.ProductCode, M.ProductCode) = TP.ProductCode
                            AND C.RecipeID = TP.RecipeID
GROUP BY 1, 2, 3, 4
ORDER BY `NG수량` DESC
