#!/bin/bash
# 全部の完成形を作る（2 本ずつ並べて）。ログは out/regen/log/
cd /home/claude/lab; mkdir -p out/regen/log
KEYS="$@"
printf "%s\n" $KEYS | xargs -P 2 -I{} sh -c 'timeout 1700 python3 regen/build_one.py {} > out/regen/log/$(echo {} | tr : _).log 2>&1; echo "{} rc=$?" >> out/regen/log/_done.txt'
