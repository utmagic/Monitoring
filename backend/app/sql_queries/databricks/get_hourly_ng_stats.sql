WITH filtered_hsqi AS (
    SELECT
        hsqi.v_cid,
        hsqi.PopupTime,
        hsqi.NGCODE,
        hfri.ProductCode,
        hfri.Recipe_Name
    FROM dap_global.bronze_rdb.g_be21_h_st_qrcode_info hsqi
    INNER JOIN dap_global.bronze_rdb.g_be21_h_ft_recipe_info hfri
        ON hsqi.RecipeID = hfri.SysID
    WHERE hsqi.NGCode != 0
      AND hsqi.CompleteTime BETWEEN '{from_time}' AND '{to_time}'
      {product_code_filter}
      {recipe_filter}
),
top_ng_positions AS (
    SELECT
        COALESCE(hfni.NGName, CAST(f.NGCODE AS STRING)) AS ng_position,
        COUNT(*) as ng_count
    FROM filtered_hsqi f
    LEFT JOIN dap_global.bronze_rdb.g_be21_h_ft_ng_info hfni
        ON f.NGCODE = hfni.NgCode
    GROUP BY COALESCE(hfni.NGName, CAST(f.NGCODE AS STRING))
    ORDER BY ng_count DESC
    LIMIT 5
),
hourly_ng_data AS (
    SELECT
        DATE_FORMAT(f.PopupTime, 'yyyy-MM-dd HH:00:00') AS hour_time,
        COALESCE(hfni.NGName, CAST(f.NGCODE AS STRING)) AS ng_position,
        wel.zig_id AS jig_number,
        COUNT(*) as ng_count
    FROM filtered_hsqi f
    LEFT JOIN (SELECT V_Connecor_ID,
                      (CASE WHEN UnitNum % 2 = 0 THEN '2' ELSE '1' END) AS Zig_ID
                 FROM dap_global.bronze_rdb.g_be21_h_rt_wel_tray_popup
                WHERE ProdAreaID = 1200 AND DelFlag = 'N') AS wel
    ON f.V_CID = wel.V_Connecor_ID
    LEFT JOIN dap_global.bronze_rdb.g_be21_h_ft_ng_info hfni
        ON f.NGCODE = hfni.NgCode
    INNER JOIN top_ng_positions top
        ON COALESCE(hfni.NGName, CAST(f.NGCODE AS STRING)) = top.ng_position
    GROUP BY
        DATE_FORMAT(f.PopupTime, 'yyyy-MM-dd HH:00:00'),
        COALESCE(hfni.NGName, CAST(f.NGCODE AS STRING)),
        wel.zig_id
)
-- 메인 결과: 각 시간대별 NG위치별 데이터 + 양품 데이터를 UNION ALL로 결합
SELECT
    hour_time,
    ng_position,
    jig1_count,
    jig2_count,
    ok_cnt
FROM (
    -- 1. 상위 5개 NG 발생 건수 (Jig별 분리)
    SELECT
        hour_time,
        ng_position,
        SUM(CASE WHEN jig_number = '1' THEN ng_count ELSE 0 END) as jig1_count,
        SUM(CASE WHEN jig_number = '2' THEN ng_count ELSE 0 END) as jig2_count,
        0 as ok_cnt
    FROM hourly_ng_data
    GROUP BY hour_time, ng_position

    UNION ALL

    -- 2. 양품(NGCode=0) 발생 건수 (시간대별)
    SELECT
        DATE_FORMAT(hsqi.PopupTime, 'yyyy-MM-dd HH:00:00') AS hour_time,
        '' AS ng_position,
        0 AS jig1_count,
        0 AS jig2_count,
        COUNT(*) AS ok_cnt
    FROM dap_global.bronze_rdb.g_be21_h_st_qrcode_info hsqi
    INNER JOIN dap_global.bronze_rdb.g_be21_h_ft_recipe_info hfri
        ON hsqi.RecipeID = hfri.SysID
    WHERE hsqi.NGCode = 0
      AND hsqi.CompleteTime BETWEEN '{from_time}' AND '{to_time}'
      {product_code_filter}
      {recipe_filter}
    GROUP BY DATE_FORMAT(hsqi.PopupTime, 'yyyy-MM-dd HH:00:00')
)
ORDER BY hour_time ASC, ng_position DESC 