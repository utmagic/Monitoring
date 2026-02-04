WITH filtered_hsqi AS (
-- 첫 번째 데이터셋: QR 코드 정보 기반 NG 내역
    SELECT 
        hsqi.v_cid, 
        hsqi.qrcode, 
        hfri.Recipe_Name, 
        hsqi.ProductCode, 
        hsqi.PopupTime, 
        hsqi.NGCODE
    FROM dap_global.bronze_rdb.g_be21_h_st_qrcode_info hsqi
    INNER JOIN dap_global.bronze_rdb.g_be21_h_ft_recipe_info hfri 
        ON hsqi.RecipeID = hfri.SysID
    WHERE hsqi.NGCode != 0 
      AND hsqi.CompleteTime BETWEEN '{from_time}' AND '{to_time}'
    UNION ALL
    -- 두 번째 데이터셋: PCB 솔더링 체크 기반 NG 내역
    SELECT 
        NULL AS v_cid, 
        NULL AS qrcode, 
        hfri.Recipe_Name, 
        hfri.ProductCode, 
        pcb.MSGTIME AS PopupTime, 
        CAST(pcb.NG_CODE AS STRING) AS NGCode
    FROM dap_global.bronze_rdb.g_be21_h_rt_doa_pcb_soldering_check pcb
    LEFT JOIN dap_global.bronze_rdb.g_be21_h_ft_recipe_info hfri
        ON pcb.recipeid = hfri.sysid
    WHERE pcb.NG_CODE != 0
      AND pcb.DelFlag = 'N'
      -- 복합 조건 최적화 (NOT AND -> OR 방식 고려 또는 명시적 제외)
      AND NOT (pcb.ProdAreaID = '4353' AND pcb.NG_CODE = '2260')
      AND pcb.MSGTIME BETWEEN '{from_time}' AND '{to_time}'
),
calc_intervals AS (
    -- 1. 각 NG위치별로 시간순 정렬하여 '이전 발생 건과의 간격(초)' 계산
    SELECT 
        f.*,
        unix_timestamp(f.PopupTime) - 
        unix_timestamp(LAG(f.PopupTime) OVER (PARTITION BY f.NGCODE ORDER BY f.PopupTime ASC)) AS diff_seconds
    FROM filtered_hsqi f
),
group_avg AS (
    -- 2. 각 NG위치(그룹)별로 전체 평균 간격(초)을 계산 (ROWS BETWEEN 범위 지정 없음 = 전체 그룹 대상)
    SELECT 
        c.*,
        AVG(c.diff_seconds) OVER (PARTITION BY c.NGCODE) AS final_group_avg_seconds
    FROM calc_intervals c
),
filtered_wel AS (
    SELECT V_Connecor_ID, indexInfo, tray_id, UnitNum
    FROM dap_global.bronze_rdb.g_be21_h_rt_wel_tray_popup
    WHERE ProdAreaID = 1200 AND DelFlag = 'N'
)
SELECT       
    t.v_cid, 
    t.qrcode, 
    t.Recipe_Name, 
    t.ProductCode,          
    t.PopupTime AS `발생(배출)시간`,    
    COALESCE(hfni.NGName, CAST(t.NGCODE AS STRING)) AS `NG위치`,
    QisDoa.PrimerId_Ack AS `뇌관ID`,
    CASE 
        WHEN LEFT(t.v_cid, 1) = '2' THEN '1'
        WHEN LEFT(t.v_cid, 1) = '3' THEN '2'
        WHEN LEFT(t.v_cid, 1) = '7' THEN '3'
        WHEN LEFT(t.v_cid, 1) = '8' THEN '4'
        ELSE '99'
    END || '-' || wel.indexInfo AS `권취기/인텍스번호`,    
    CASE WHEN QisEla.Inject_Pass != 0 THEN QisEla.Mold_Num ELSE NULL END AS `사출 CAVITY`,    
    TRIM(
        CASE 
            WHEN wel.tray_id IS NOT NULL AND wel.tray_id != '' THEN 
                wel.tray_id || '-' || (CASE WHEN wel.UnitNum % 2 = 0 THEN '2' ELSE '1' END)
            ELSE '' 
        END || ' / ' ||
        CASE 
            WHEN QisDoa.TrayID IS NOT NULL THEN
                QisDoa.TrayID || '-' || (CASE WHEN QisDoa.productnum = 1 THEN '1' ELSE '2' END)
            ELSE ''
        END
    ) AS `트레이번호(각선조립/뇌관조립)`,
    -- 3. 해당 NG그룹의 전체 평균 주기를 분 단위로 변환
    ROUND(t.final_group_avg_seconds / 60, 2) AS `NG그룹별_평균발생주기(분)`
FROM group_avg t
LEFT JOIN dap_global.bronze_rdb.g_be21_h_ft_ng_info hfni ON t.NGCODE = hfni.NgCode
LEFT JOIN filtered_wel wel ON t.v_cid = wel.V_Connecor_ID
LEFT JOIN dap_global.bronze_rdb.g_be21_h_rt_qis_doa QisDoa ON t.qrcode = QisDoa.CID
LEFT JOIN dap_global.bronze_rdb.g_be21_h_rt_qis_ela QisEla ON t.v_cid = QisEla.V_CID
