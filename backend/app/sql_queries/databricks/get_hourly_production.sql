-- 시간대별 전체 생산량 조회
SELECT
    DATE_FORMAT(hsqi.CompleteTime, 'yyyy-MM-dd HH:00:00') AS hour_time,
    COUNT(*) as total_production,
    SUM(CASE WHEN hsqi.NGCode != 0 THEN 1 ELSE 0 END) as total_ng,
    COUNT(*) - SUM(CASE WHEN hsqi.NGCode != 0 THEN 1 ELSE 0 END) as good_count
FROM dap_global.bronze_rdb.g_be21_h_st_qrcode_info hsqi
INNER JOIN dap_global.bronze_rdb.g_be21_h_ft_recipe_info hfri
    ON hsqi.RecipeID = hfri.SysID
WHERE hsqi.CompleteTime BETWEEN '{from_time}' AND '{to_time}'
  {product_code_filter}
  {recipe_filter}
GROUP BY DATE_FORMAT(hsqi.CompleteTime, 'yyyy-MM-dd HH:00:00')
ORDER BY hour_time
