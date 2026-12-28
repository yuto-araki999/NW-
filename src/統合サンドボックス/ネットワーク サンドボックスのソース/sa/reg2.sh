#!/bin/bash
# 3-2 の回帰試験（2 回目、git の表示を直したビルド）
cd /home/claude/lab
R=out/sa/reg
python3 sa/gen_sa.py > $R/00_build.log 2>&1 && python3 build.py >> $R/00_build.log 2>&1
SA_TPL=1 timeout 900 python3 sa/run_sa213.py > $R/01_213.log 2>&1
(cd shiken/ft && timeout 1500 python3 t_sa.py > ../../$R/02_214.log 2>&1)
timeout 1200 python3 run_answers_auto.py 199 > $R/03_ans199.log 2>&1
timeout 900 python3 ts_auto.py 202-1 202-2 202-3 > $R/04_ts202.log 2>&1
(cd shiken/ft && timeout 900 python3 ft_auto.py 199 > ../../$R/05_ft199.log 2>&1)
(cd shiken/ft && timeout 900 python3 henkou_auto.py 199 > ../../$R/06_hk199.log 2>&1)
(cd shiken/ft && timeout 900 python3 build_odai9.py > ../../$R/07_b9.log 2>&1 && timeout 900 python3 henkou_rest.py 9 > ../../$R/07_hk9.log 2>&1)
(cd shiken/ft && timeout 900 python3 henkou_virt.py 113 > ../../$R/08_hk113.log 2>&1)
(cd shiken/ft && timeout 900 python3 ft_sv2.py 113 > ../../$R/08_ft113.log 2>&1)
timeout 2400 python3 t_smoke.py > $R/09_smoke.log 2>&1
timeout 1200 python3 t_compat.py > $R/10_compat.log 2>&1
timeout 1800 python3 test_tshoot_sv3.py > $R/11_tsv3.log 2>&1
echo ALLDONE > $R/99_done.log
