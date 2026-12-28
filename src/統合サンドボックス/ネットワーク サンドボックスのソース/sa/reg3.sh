#!/bin/bash
cd /home/claude/lab
R=out/sa/reg
timeout 900 python3 ts_auto.py 202-2 > $R/12_ts202_2.log 2>&1
timeout 900 python3 ts_auto.py 202-3 > $R/13_ts202_3.log 2>&1
(cd shiken/ft && timeout 900 python3 henkou_rest.py 9 > ../../$R/14_hk9.log 2>&1)
(cd shiken/ft && timeout 900 python3 henkou_auto.py 199 > ../../$R/15_hk199.log 2>&1)
echo DONE > $R/98_done3.log
