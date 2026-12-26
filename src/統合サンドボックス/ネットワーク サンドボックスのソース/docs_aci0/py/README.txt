APIC の REST API を使うためのメモ（お題 71）
  APIC1 の OOB 管理アドレス：https://10.60.99.1
  ユーザー：admin　パスワード：ApicLab#2026（ラボ用の値）
  このサーバー（AUTO1）には Python 3 と requests が入っています。
  例：curl -sk -X POST https://10.60.99.1/api/aaaLogin.json -d '{"aaaUser":{"attributes":{"name":"admin","pwd":"ApicLab#2026"}}}'
