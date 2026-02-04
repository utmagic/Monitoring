WITH QRCodeSummary AS (
    SELECT
        PalletteLotID,
        BoxLotID,
        COUNT(1) AS QRCodeCnt
    FROM dap_global.bronze_rdb.g_be21_h_st_qrcode_info
    WHERE PalletteLotID IS NOT NULL
    GROUP BY PalletteLotID, BoxLotID
),
BoxMasterInfo AS (
    SELECT 
        BDATE, 
        BoxID, 
        QTY AS MasterQty
    FROM dap_global.bronze_rdb.g_be21_h_rt_box_info
    WHERE BDATE BETWEEN CAST('{to_time}' AS DATE) - INTERVAL 10 DAYS AND CAST('{to_time}' AS DATE)
)
SELECT 
    B.BDATE AS `박스일자`,
    A.PalletteLotID AS `팔레트번호`,
    A.BoxLotID AS `박스번호`,
    A.QRCodeCnt AS `포장수량`,
    B.MasterQty AS `계획수량`
FROM QRCodeSummary A
INNER JOIN BoxMasterInfo B 
    ON A.BoxLotID = B.BoxID
WHERE A.QRCodeCnt <> B.MasterQty
ORDER BY 1,2,3