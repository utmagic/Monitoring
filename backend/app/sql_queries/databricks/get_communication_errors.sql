SELECT
    hsqi.PopupTime AS `발생일시`,
    hsqi.PalletteLotID AS `팔레트ID`,
    hsqi.BoxLotID AS `박스ID`,
    qda.DOAVISION_QR,
    qda.DOAVISION_QRACK
FROM dap_global.bronze_rdb.g_be21_h_st_qrcode_info hsqi
LEFT JOIN (
    SELECT
        CID,
        CASE WHEN PCB1_Pass IN (1, 2) THEN PCB1_Pass ELSE PCB2_Pass END AS DOACheckComm,
        PrimerId_Ack AS DOAVISION_QR,
        PrimerId AS DOAVISION_QRACK
    FROM dap_global.bronze_rdb.g_be21_h_rt_qis_doa
) qda
    ON hsqi.qrcode = qda.CID
WHERE hsqi.CompleteTime BETWEEN '{from_time}' AND '{to_time}'
  AND qda.DOACheckComm NOT IN (0, 3)
  AND (
      TRIM(COALESCE(qda.DOAVISION_QR, '')) = ''
      OR TRIM(COALESCE(qda.DOAVISION_QRACK, '')) = ''
      OR qda.DOAVISION_QR != qda.DOAVISION_QRACK
  )
ORDER BY hsqi.PopupTime DESC
