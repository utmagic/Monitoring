SELECT
    ProductCode AS `제품코드`,
    Recipe_Name AS Recipe,
    COUNT(NGName) AS `총수량`
FROM
(
    SELECT
        hsqi.ProductCode,
        hfri.Recipe_Name as Recipe_Name,
        CASE WHEN hfni.NGName IS NULL THEN CAST(hsqi.NGCODE AS string) ELSE hfni.NGName END AS NGName,
        hsqi.PopupTime as PopupTime
    FROM dap_global.bronze_rdb.g_be21_h_st_qrcode_info hsqi
    LEFT JOIN dap_global.bronze_rdb.g_be21_h_ft_recipe_info hfri
        ON hsqi.RecipeID = hfri.SysID
    LEFT JOIN dap_global.bronze_rdb.g_be21_h_ft_ng_info hfni
        ON hsqi.NGCode = hfni.NgCode
    WHERE hsqi.CompleteTime BETWEEN '{from_time}' AND '{to_time}'
        AND hsqi.v_cid != ''
        AND hsqi.NGCode != 0

    UNION ALL

    SELECT
        hfri.ProductCode,
        hfri.Recipe_Name as Recipe_Name,
        CASE WHEN hfni.NgCode IS NULL THEN CAST(pcb.NG_CODE AS string) ELSE hfni.NGNAME END AS NGName,
        pcb.MSGTIME AS PopupTime
    FROM dap_global.bronze_rdb.g_be21_h_rt_doa_pcb_soldering_check pcb
    LEFT JOIN dap_global.bronze_rdb.g_be21_h_ft_recipe_info hfri
        ON hfri.sysid = pcb.recipeid
    LEFT JOIN dap_global.bronze_rdb.g_be21_h_ft_ng_info hfni
        ON pcb.NG_CODE = hfni.NgCode
    WHERE pcb.NG_CODE != 0
        AND pcb.DelFlag = 'N'
        AND NOT (pcb.ProdAreaID = '4353' AND pcb.NG_CODE = '2260')
        AND pcb.msgtime BETWEEN '{from_time}' AND '{to_time}'
) as A
GROUP BY ProductCode, Recipe_Name
ORDER BY `총수량` DESC
