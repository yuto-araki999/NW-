from harness import H
h=H()
h.tpl("odai127")
# --- ① Squid ---
o=h.run("PROXY01",["dnf install -y squid","grep -c '^acl localnet' /etc/squid/squid.conf"])
h.ok("Complete!" in o and "\n8" in o, "squid installed (default localnet = 8 private ranges)", o)
o=h.run("PROXY01",["sed -i '/^acl localnet src/d' /etc/squid/squid.conf",
 "sed -i 's|^acl SSL_ports port 443|acl localnet src 10.127.10.0/24\\nacl localnet src 10.127.20.0/24\\nacl blocked dstdomian .games.example\\nacl SSL_ports port 443|' /etc/squid/squid.conf",
 "sed -i 's|^http_access allow localnet|http_access deny blocked\\nhttp_access allow localnet|' /etc/squid/squid.conf","squid -k parse; echo rc=$?"])
h.ok("FATAL: Invalid ACL type 'dstdomian'" in o and "Bungled /etc/squid/squid.conf line 11" in o and "rc=1" in o, "squid -k parse finds the typo", o)
o=h.run("PROXY01",["sed -i 's/dstdomian/dstdomain/' /etc/squid/squid.conf","squid -k parse 2>&1 | tail -1; echo rc=$?","systemctl enable --now squid","firewall-cmd --permanent --add-service=squid","firewall-cmd --reload","ss -lntp | grep 3128"])
h.ok("Initializing https:// proxy context" in o and "rc=0" in o and '"squid"' in o, "squid running on 3128", o)
# --- ② PC01 ---
o=h.run("PC01",["Invoke-WebRequest -Uri http://www.example.com/ -UseBasicParsing"])
h.ok("Unable to connect to the remote server" in o, "direct access blocked by GW-RT", o)
o=h.run("PC01",["(Invoke-WebRequest -Uri http://www.example.com/ -UseBasicParsing -Proxy http://proxy01.minato.local:3128).StatusCode","Invoke-WebRequest -Uri http://www.games.example/ -UseBasicParsing -Proxy http://proxy01.minato.local:3128","curl.exe -s -x http://proxy01.minato.local:3128 http://www.example.net/"])
h.ok("\n200" in o and "Access Denied." in o and "Example Net" in o, "PC01 via proxy: allowed / blocked domain", o)
o=h.run("PROXY01",["tail -n 3 /var/log/squid/access.log"])
h.ok("10.127.20.101 TCP_MISS/200" in o and "TCP_DENIED/403" in o and "http://www.games.example/" in o, "access.log", o)
# --- ③ dnf through the proxy ---
o=h.run("APP01",["dnf install -y postfix"])
h.ok("Curl error (28)" in o, "APP01 cannot reach the mirrors directly", o)
for n in ["APP01","MAIL01"]:
  o=h.run(n,["echo 'proxy=http://proxy01.minato.local:3128' >> /etc/dnf/dnf.conf","dnf install -y postfix s-nail"])
  h.ok("Complete!" in o, n+": dnf through the proxy", o)
o=h.run("PROXY01",["grep -c 'CONNECT mirrors.rockylinux.org:443' /var/log/squid/access.log"])
h.ok("\n0" not in o, "mirror access logged as CONNECT", o)
# --- ④ MAIL01 ---
o=h.run("MAIL01",["postconf -e 'myhostname = mail01.minato.local'","postconf -e 'mydomain = minato.local'","postconf -e 'myorigin = $mydomain'","postconf -e 'inet_interfaces = all'",
 "postconf -e 'mydestination = $myhostname, localhost.$mydomain, localhost, $mydomain'","postconf -e 'mynetworks = 127.0.0.0/8, 10.127.10.0/24'","postconf -e 'home_mailbox = Maildir/'",
 "postconf mynetworks mydestination","postconf -x mydestination","echo 'admin:  ops1' >> /etc/aliases","newaliases","postalias -q admin hash:/etc/aliases","systemctl enable --now postfix","firewall-cmd --permanent --add-service=smtp","firewall-cmd --reload","ss -lntp | grep ':25 '"])
h.ok("mydestination = mail01.minato.local, localhost.minato.local, localhost, minato.local" in o and "\nops1" in o and '"master"' in o, "MAIL01 configured", o)
o=h.run("MAIL01",["postconf -e 'mynetworks = 10.127.10.1/24'","postfix check; echo rc=$?"])
h.ok("non-null host address bits" in o and "rc=1" in o, "postfix check catches a bad mynetworks", o)
h.run("MAIL01",["postconf -e 'mynetworks = 127.0.0.0/8, 10.127.10.0/24'"])
# --- ⑤ APP01 null client ---
o=h.run("APP01",["postconf -e 'relayhost = [mail01.minato.local]'","postconf -e 'inet_interfaces = loopback-only'","postconf -e 'mydestination ='","postconf -e 'myorigin = $mydomain'","systemctl enable --now postfix","ss -lnt | grep ':25 '",
 "echo 'disk usage 85%' | mail -s 'APP01 alert' admin@minato.local","tail -n 2 /var/log/maillog"])
h.ok("0.0.0.0:25" not in o and "relay=mail01.minato.local[10.127.10.25]:25" in o and "status=sent" in o, "APP01 relays to MAIL01, does not listen on the network", o)
o=h.run("MAIL01",["grep 'orig_to=<admin@minato.local>' /var/log/maillog","cat /home/ops1/Maildir/new/*"])
h.ok("delivered to maildir" in o and "Subject: APP01 alert" in o and "disk usage 85%" in o, "delivered to ops1's Maildir", o)
# --- ⑥ outside ---
o=h.run("APP01",["echo 'hello partner' | mail -s 'Order 123' partner@example.net"])
o=h.run("MAIL01",["grep 'partner@example.net' /var/log/maillog | tail -1"])
o2=h.run("EXT01",["grep -c '^From ' /var/spool/mail/partner","grep Subject /var/spool/mail/partner"])
h.ok("relay=mail.example.net[203.0.113.10]:25" in o and "Order 123" in o2, "relayed to example.net by MX", o+o2)
o=h.run("PC01",["Send-MailMessage -SmtpServer mail01.minato.local -From pc01@minato.local -To admin@minato.local -Subject 'from PC01' -Body 'test'","Send-MailMessage -SmtpServer mail01.minato.local -From pc01@minato.local -To partner@example.net -Subject 'relay?' -Body 'test'"])
o2=h.run("MAIL01",["grep 'NOQUEUE: reject' /var/log/maillog","ls /home/ops1/Maildir/new | wc -l"])
h.ok("Relay access denied" in o and "454 4.7.1 <partner@example.net>: Relay access denied" in o2 and "\n2" in o2, "PC01: local delivery ok, relay to outside refused", o+o2)
# --- trouble: the server is down, the queue keeps the mail ---
h.run("MAIL01",["systemctl stop postfix"])
o=h.run("APP01",["echo again | mail -s 'while down' admin@minato.local","mailq"])
h.ok("Connection refused" in o and "admin@minato.local" in o.split("mailq")[1], "MAIL01 down: deferred in APP01's queue", o)
h.run("MAIL01",["systemctl start postfix"])
o=h.run("APP01",["postqueue -f","mailq"])
h.ok("Mail queue is empty" in o, "flushed after MAIL01 is back", o)
o=h.run("MAIL01",["echo x | mail -s t nouser@minato.local","grep nouser /var/log/maillog","ls /root/Maildir/new | wc -l"])
h.ok("status=bounced (unknown user: \"nouser\")" in o and "\n1" in o, "unknown user bounces to the sender", o)
h.done()
