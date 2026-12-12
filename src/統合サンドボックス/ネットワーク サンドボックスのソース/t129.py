from harness import H
h=H()
h.tpl("odai129")
PW="App#Db2026"
# --- ① DB01 ---
o=h.run("DB01",["dnf install -y postgresql-server","systemctl start postgresql; echo rc=$?","journalctl -u postgresql -n 8 --no-pager"])
h.ok("rc=1" in o and "postgresql-setup --initdb" in o, "start before initdb fails", o)
o=h.run("DB01",["postgresql-setup --initdb","systemctl enable --now postgresql","psql -c 'select 1'","sudo -u postgres psql -c 'select version();'"])
h.ok("Initialized" in o and 'role "root" does not exist' in o and "PostgreSQL 13.16" in o, "initdb, peer authentication", o)
o=h.run("DB01",["sudo -u postgres psql -c \"CREATE USER app WITH PASSWORD '"+PW+"';\"","sudo -u postgres psql -c 'CREATE DATABASE appdb OWNER app;'","sudo -u postgres psql -l","psql -h localhost -U app -d appdb -c 'select 1'"])
h.ok("CREATE ROLE" in o and "CREATE DATABASE" in o and "appdb" in o and "Ident authentication failed" in o, "role and database; localhost uses ident", o)
o=h.run("APP01",["dnf install -y postgresql","psql -h db01.minato.local -U app -d appdb -c 'select 1'"])
h.ok("No route to host" in o, "firewalld blocks 5432", o)
h.run("DB01",["firewall-cmd --permanent --add-service=postgresql","firewall-cmd --reload"])
o=h.run("APP01",["psql -h db01.minato.local -U app -d appdb -c 'select 1'"])
h.ok("Connection refused" in o, "listen_addresses = localhost: refused", o)
o=h.run("DB01",["sed -i \"s/^#listen_addresses = 'localhost'/listen_addresses = '*'/\" /var/lib/pgsql/data/postgresql.conf","systemctl restart postgresql","ss -lntp | grep 5432"])
h.ok("0.0.0.0:5432" in o, "listening on all addresses", o)
o=h.run("APP01",["psql -h db01.minato.local -U app -d appdb -c 'select 1'"])
h.ok("no pg_hba.conf entry for host \"10.129.20.21\", user \"app\", database \"appdb\"" in o, "pg_hba has no entry", o)
o=h.run("DB01",["sed -i \"s/^#password_encryption = md5/password_encryption = scram-sha-256/\" /var/lib/pgsql/data/postgresql.conf",
 "echo 'host    appdb           app             10.129.20.0/24          scram-sha-256' >> /var/lib/pgsql/data/pg_hba.conf","systemctl reload postgresql"])
o=h.run("APP01",["PGPASSWORD='"+PW+"' psql -h db01.minato.local -U app -d appdb -c 'select 1'"])
h.ok("password authentication failed" in o, "password stored as md5: scram fails", o)
h.run("DB01",["sudo -u postgres psql -c \"ALTER USER app WITH PASSWORD '"+PW+"';\""])
o=h.run("APP01",["export PGPASSWORD='"+PW+"'","psql -h db01.minato.local -U app -d appdb -c 'select current_user'","psql -h db01.minato.local -U app -d appdb -f /root/schema.sql","psql -h db01.minato.local -U app -d appdb -c '\\dt'","psql -h db01.minato.local -U app -d appdb -c 'SELECT * FROM orders ORDER BY id;'","unset PGPASSWORD"])
h.ok("current_user" in o and " app " in o and "INSERT 0 3" in o and "public | orders | table | app" in o and "A4 paper" in o, "schema loaded as app", o)
# --- ② Tomcat ---
o=h.run("APP01",["dnf install -y tomcat","mkdir -p /etc/minato","sed -e 's/DB_HOST/db01.minato.local/' -e 's/DB_NAME/appdb/' -e 's/DB_USER/app/' -e 's/DB_PASSWORD/"+PW+"/' /root/app.properties.sample > /etc/minato/app.properties","chmod 600 /etc/minato/app.properties",
 "cp /root/minato-order.war /var/lib/tomcat/webapps/","systemctl enable --now tomcat","curl -s http://localhost:8080/minato-order/"])
h.ok("Complete!" in o and "(Permission denied)" in o, "app.properties not readable by tomcat: 500", o)
o=h.run("APP01",["chown root:tomcat /etc/minato/app.properties","chmod 640 /etc/minato/app.properties","curl -s http://localhost:8080/minato-order/","curl -s http://localhost:8080/minato-order/health","ls /var/lib/tomcat/webapps/","grep -c Deploying /var/log/tomcat/catalina.*.log","firewall-cmd --permanent --add-port=8080/tcp","firewall-cmd --reload"])
h.ok("orders: 3" in o and "OK db=appdb user=app" in o and "minato-order.war" in o, "app works on APP01", o)
# --- ③ Apache ---
o=h.run("WEB01",["dnf install -y httpd","cat > /etc/httpd/conf.d/order.conf <<'EOF'","ProxyPass        /order/ http://app01.minato.local:8080/minato-order/","ProxyPassReverse /order/ http://app01.minato.local:8080/minato-order/","EOF",
 "httpd -t","systemctl enable --now httpd","firewall-cmd --permanent --add-service=http","firewall-cmd --reload","curl -s -o /dev/null -w '%{http_code}\\n' http://localhost/order/","grep -c denied /var/log/audit/audit.log"])
h.ok("Syntax OK" in o and "\n503" in o, "SELinux blocks the proxy: 503", o)
o=h.run("WEB01",["setsebool -P httpd_can_network_connect 1","curl -s http://localhost/order/"])
h.ok("orders: 3" in o, "proxy works after setsebool", o)
o=h.run("CL01",["curl -s http://www.minato.local/order/","curl -s -X POST 'http://www.minato.local/order/orders?item=pen&qty=3'","curl -s http://www.minato.local/order/orders"])
h.ok("created id=4" in o and "4,pen,3" in o, "CL01 lists and adds orders through 3 tiers", o)
o=h.run("DB01",["sudo -u postgres psql -d appdb -c 'SELECT count(*) FROM orders;'"])
h.ok(" 4" in o, "row stored in PostgreSQL", o)
# --- trouble: the database stops ---
h.run("DB01",["systemctl stop postgresql"])
o=h.run("CL01",["curl -s http://www.minato.local/order/ | grep -o 'Connection to [^ ]* refused'"])
h.ok("Connection to db01.minato.local:5432 refused" in o, "DB down: 500 with PSQLException", o)
h.done()
