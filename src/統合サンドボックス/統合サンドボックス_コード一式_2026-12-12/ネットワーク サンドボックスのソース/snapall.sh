cd /home/claude/lab
run(){ SNAPOUT=out/awsdump/odai$1.json SNAPN=$2 timeout 1500 python3 t$1.py > /tmp/claude-0/s$1.txt 2>&1; echo "$1 $(tail -1 /tmp/claude-0/s$1.txt | head -c 60) $(grep -c '^SNAP' /tmp/claude-0/s$1.txt)" >> /tmp/claude-0/snapall.log; }
: > /tmp/claude-0/snapall.log
run 139 12 & run 140 6 & run 141 12 & run 142 10 & wait
run 143 9 & run 144 30 & run 145 21 & run 146 26 & wait
run 147 16 & run 148 16 & run 149 5 & wait
echo ALLDONE >> /tmp/claude-0/snapall.log
