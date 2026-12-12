from harness import H
h=H()
h.tpl("odai123")
# look around
o=h.run("APP01",["df -hT","ls -lh /var/log/minato","du -sh /var/log/*","systemctl status minato-app","ps -eo pid,user,%cpu,%mem,rss,comm --sort=-%mem | head -5","uptime"])
h.ok("/data" in o and "/dev/mapper/vgdata-lvdata" in o, "/data mounted", o)
h.ok("1.4G" in o and "app.log" in o and "615M" in o, "big app logs", o)
h.ok("active (running)" in o and "/etc/systemd/system/minato-app.service" in o, "app service from /etc/systemd/system", o)
h.ok("java" in o and "minato" in o, "ps shows the java app", o)
h.ok("17 days" in o, "uptime 17 days", o)
# ① sysstat
o=h.run("APP01",["sar","dnf install -y sysstat","systemctl enable --now sysstat","systemctl list-timers","sar","sar -u 1 2","ls /var/log/sa"])
h.ok("command not found" in o, "sar needs sysstat", o)
h.ok("sysstat-collect.timer" in o and "LINUX RESTART" in o and "Average:" in o, "sysstat collecting", o)
h.js("perfOf(App.net.dev('app')).hist.since=Date.now()-3700000,perfOf(App.net.dev('app')).restarts=[Date.now()-3700000],1")
o=h.run("APP01",["sar -u","sar -r","sar -q","sar -d -p","iostat -x","vmstat 1 2","free -m","top -b -n 1 -o %MEM | head -9"])
h.ok(o.count(":01        all")>=5 and "kbmemused" in o and "ldavg-1" in o and "vgdata-lvdata" in o, "sar history reports", o)
h.ok("java" in o.split("COMMAND")[-1].splitlines()[1], "top sorted by memory shows java first", o)
# ② logrotate: insecure parent directory without su
conf="/var/log/minato/*.log {\n    daily\n    rotate 14\n    missingok\n    notifempty\n    compress\n    delaycompress\n    dateext\n    copytruncate\n}"
o=h.run("APP01",["cat > /etc/logrotate.d/minato <<'EOF'"]+conf.split("\n")+["EOF","logrotate -d /etc/logrotate.d/minato"])
h.ok("parent directory has insecure permissions" in o, "logrotate refuses group-writable dir without su", o)
o=h.run("APP01",["sed -i 's/^    copytruncate/    copytruncate\\n    su minato minato/' /etc/logrotate.d/minato","cat /etc/logrotate.d/minato","logrotate -d -f /etc/logrotate.d/minato"])
h.ok("su minato minato" in o and "insecure" not in o.split("logrotate -d")[-1] and "copying /var/log/minato/app.log" in o, "dry run with su", o)
o=h.run("APP01",["logrotate -vf /etc/logrotate.d/minato","ls -lh /var/log/minato","cat /var/lib/logrotate/logrotate.status"])
h.ok("app.log-2026" in o and "access.log-2026" in o, "rotated with dateext", o)
h.ok("truncating /var/log/minato/app.log" in o, "copytruncate", o)
h.ok('"/var/log/minato/app.log"' in o, "state file", o)
import time; time.sleep(2.2)
o=h.run("APP01",["ls -l /var/log/minato/app.log","systemctl is-active minato-app","logrotate -f /etc/logrotate.d/minato"])
h.ok("already exists, skipping rotation" in o, "second forced rotation the same day is skipped", o)
h.ok("\nactive" in o, "app keeps running", o)
sz=[l for l in o.splitlines() if l.endswith("app.log") and not l.startswith("[")][0].split()[4]
h.ok(sz!="0" and int(sz)<100000, "app keeps writing to the truncated file", o)
# ③ journald
o=h.run("APP01",["journalctl --list-boots","journalctl -b -1","mkdir -p /etc/systemd/journald.conf.d","printf '[Journal]\\nStorage=persistent\\nSystemMaxUse=500M\\n' > /etc/systemd/journald.conf.d/persistent.conf","systemctl restart systemd-journald","ls /var/log/journal","journalctl --disk-usage"])
h.ok("no persistent journal" in o, "volatile journal at first", o)
h.ok("journalctl --disk-usage" in o and len([l for l in o.split("ls /var/log/journal")[1].splitlines() if l.strip() and not l.startswith("[")])>=1, "persistent journal dir created", o)
o=h.run("APP01",["reboot"])
o=h.run("APP01",["journalctl --list-boots","journalctl -b -1 -n 3","systemctl is-active minato-app","df -h /data"])
h.ok(" -1 " in o and "  0 " in o, "two boots listed", o)
h.ok("-- No entries --" not in o.split("-b -1 -n 3")[1].split("[root")[0], "previous boot logs", o)
h.ok("\nactive" in o, "minato-app is enabled: it starts after reboot", o)
o=h.run("APP01",["systemctl disable minato-app","systemctl enable minato-app"])
h.ok("Created symlink /etc/systemd/system/multi-user.target.wants/minato-app.service → /etc/systemd/system/minato-app.service" in o, "enable custom unit", o)
# ④ disk check script and timer (with the classic mistakes first)
script=["#!/bin/bash","# 使用率がしきい値以上のファイルシステムを syslog に警告する","THRESHOLD=80","df -P -x tmpfs -x devtmpfs | awk 'NR>1 {sub(\"%\",\"\",$5); print $5, $6}' | while read use mp; do","  if [ \"$use\" -ge \"$THRESHOLD\" ]; then","    logger -p user.warning -t diskcheck \"WARNING: ${mp} is ${use}% used\"","  fi","done"]
o=h.run("APP01",["cat > /usr/local/bin/check_disk.sh <<'EOF'"]+script+["EOF",
  "cat > /etc/systemd/system/check-disk.service <<'EOF'","[Unit]","Description=Disk usage check","","[Service]","Type=oneshot","ExecStart=/usr/local/bin/check_disk.sh","EOF",
  "cat > /etc/systemd/system/check-disk.timer <<'EOF'","[Unit]","Description=Run disk usage check every 10 minutes","","[Timer]","OnCalendar=*:0/10","Persistent=true","EOF",
  "systemctl daemon-reload","systemctl start check-disk.service","systemctl status check-disk.service"])
h.ok("Permission denied" in o and "203/EXEC" in o, "script without +x fails with 203/EXEC", o)
o=h.run("APP01",["chmod +x /usr/local/bin/check_disk.sh","systemctl start check-disk.service","echo rc=$?","systemctl enable --now check-disk.timer"])
h.ok("rc=0" in o and "no installation config" in o, "service runs; timer without [Install] cannot be enabled", o)
o=h.run("APP01",["printf '\\n[Install]\\nWantedBy=timers.target\\n' >> /etc/systemd/system/check-disk.timer","systemctl enable --now check-disk.timer"])
h.ok("Warning: The unit file" in o, "changed on disk warning before daemon-reload", o)
o=h.run("APP01",["systemctl daemon-reload","systemctl enable --now check-disk.timer","systemctl list-timers","systemd-analyze calendar '*:0/10'","journalctl -t diskcheck"])
h.ok("Created symlink /etc/systemd/system/timers.target.wants/check-disk.timer" in o and "check-disk.timer" in o.split("list-timers")[1] and "-- No entries --" in o, "timer enabled, nothing to warn yet", o)
o=h.run("APP01",["fallocate -l 8.5G /data/fill.img","df -h /data","systemctl start check-disk.service","journalctl -t diskcheck","grep diskcheck /var/log/messages"])
h.ok("87%" in o and "WARNING: /data is 87% used" in o, "warning logged when /data fills", o)
# the timer fires on its own
h.js("lxCronSkew(11),1"); o=h.run("APP01",["true","systemctl status check-disk.timer","systemctl status check-disk.service"]); h.js("lxCronSkew(0),1")
h.ok("TriggeredBy: ● check-disk.timer" in o and o.count("Finished Disk usage check.")>=2, "timer fired the service", o)
o=h.run("APP01",["rm -f /data/fill.img","df -h /data"])
h.ok("/data" in o and " 2% " in o or " 1% " in o, "space back", o)
# deleted but still open: rm the app log while the app writes to it
o=h.run("APP01",["dnf install -y lsof","df -h /","rm -f /var/log/minato/app.log-*","rm -f /var/log/minato/app.log","df -h /","lsof +L1","systemctl restart minato-app","lsof +L1; echo rc=$?","ls /var/log/minato"])
h.ok("(deleted)" in o and "java" in o and "rc=1" in o, "lsof +L1 shows the deleted log until restart", o)
h.done()
