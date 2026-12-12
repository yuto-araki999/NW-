from harness import H
h=H()
h.tpl("odai126")
IQN1="iqn.1991-05.com.microsoft:node01.minato.local"; IQN2="iqn.1991-05.com.microsoft:node02.minato.local"; TGT="iqn.1991-05.com.microsoft:stor01-cluster-target"
# --- ① iSCSI target ---
o=h.run("STOR01",["Install-WindowsFeature -Name FS-iSCSITarget-Server -IncludeManagementTools","New-Item -ItemType Directory -Path D:\\iSCSI",
  "New-IscsiVirtualDisk -Path D:\\iSCSI\\Witness.vhdx -SizeBytes 1GB","New-IscsiVirtualDisk -Path D:\\iSCSI\\Data.vhdx -SizeBytes 100GB",
  "New-IscsiServerTarget -TargetName CLUSTER -InitiatorIds \"IQN:"+IQN1+"\"",
  "Add-IscsiVirtualDiskTargetMapping -TargetName CLUSTER -Path D:\\iSCSI\\Witness.vhdx","Add-IscsiVirtualDiskTargetMapping -TargetName CLUSTER -Path D:\\iSCSI\\Data.vhdx","Get-IscsiServerTarget","Get-IscsiVirtualDisk | Select-Object Path,Size,Status"])
h.ok("Success" in o and TGT in o and "LUN:1" in o and "NotConnected" in o, "target with two LUNs", o)
# --- ② initiators ---
o=h.run("NODE01",["New-IscsiTargetPortal -TargetPortalAddress 10.126.10.20"])
h.ok("The service has not been started." in o, "MSiSCSI stopped by default", o)
for n in ["NODE01","NODE02"]:
  h.run(n,["Start-Service MSiSCSI","Set-Service MSiSCSI -StartupType Automatic","New-IscsiTargetPortal -TargetPortalAddress 10.126.10.20"])
o=h.run("NODE02",["(Get-InitiatorPort).NodeAddress","Get-IscsiTarget","Connect-IscsiTarget -NodeAddress "+TGT+" -IsPersistent $true"])
h.ok(IQN2 in o and "NodeAddress" not in o.split("Get-IscsiTarget")[1].split("Connect-")[0] and "hidden from login" in o, "NODE02 not in InitiatorIds: target not offered", o)
o=h.run("STOR01",["Set-IscsiServerTarget -TargetName CLUSTER -InitiatorIds \"IQN:"+IQN1+"\",\"IQN:"+IQN2+"\"","(Get-IscsiServerTarget -TargetName CLUSTER).InitiatorIds"])
h.ok(IQN2 in o, "NODE02 added", o)
for n in ["NODE01","NODE02"]:
  o=h.run(n,["Get-IscsiTarget","Connect-IscsiTarget -NodeAddress "+TGT+" -IsPersistent $true","Get-Disk","Install-WindowsFeature -Name Failover-Clustering -IncludeManagementTools"])
  h.ok("MSFT Virtual HD" in o and o.count("Offline")>=2 and "Success" in o, n+" sees two offline LUNs", o)
o=h.run("STOR01",["(Get-IscsiServerTarget -TargetName CLUSTER).Status","(Get-IscsiServerTarget -TargetName CLUSTER).Sessions"])
h.ok("Connected" in o and IQN1 in o and IQN2 in o, "target connected from both nodes", o)
# --- ③ disks ---
o=h.run("NODE01",["Set-Disk -Number 1 -IsOffline $false","Initialize-Disk -Number 1 -PartitionStyle GPT","New-Partition -DiskNumber 1 -UseMaximumSize -DriveLetter Q","Format-Volume -DriveLetter Q -FileSystem NTFS -NewFileSystemLabel Witness -Confirm:$false",
  "Set-Disk -Number 2 -IsOffline $false","Initialize-Disk -Number 2 -PartitionStyle GPT","New-Partition -DiskNumber 2 -UseMaximumSize -DriveLetter E","Format-Volume -DriveLetter E -FileSystem NTFS -NewFileSystemLabel Data -Confirm:$false","Get-Volume"])
h.ok("Witness" in o and "Data" in o, "formatted on NODE01", o)
o=h.run("NODE02",["Get-Disk"])
h.ok("Offline" in o and "GPT" in o.split("MSFT Virtual HD")[1], "NODE02 sees the same disks (GPT, offline)", o)
# --- ④ cluster ---
o=h.run("NODE01",["Test-Cluster -Node NODE01,NODE02"])
h.ok("ClusterConditionallyApproved" in o and "Validate Network Communication" in o, "validation passes with warnings", o)
o=h.run("NODE01",["New-Cluster -Name MINATO-CL -Node NODE01,NODE02 -StaticAddress 10.126.10.50"])
h.ok("Access is denied" in o, "local Administrator cannot create the CNO", o)
h.run("NODE01",["logon MINATO\\Administrator"],["P@ssw0rd"])
o=h.run("NODE01",["New-Cluster -Name MINATO-CL -Node NODE01,NODE02 -StaticAddress 10.126.10.50","Get-ClusterNode","Get-ClusterQuorum","Get-ClusterResource"])
h.ok("MINATO-CL Cluster Disk 1" in o and "NODE02 2  Up" in o and "Cluster Disk 2     Online Available Storage" in o, "cluster with disk witness", o)
o=h.run("DC01",["Get-ADComputer MINATO-CL","Resolve-DnsName minato-cl.minato.local"])
h.ok("CN=MINATO-CL,OU=Servers" in o and "10.126.10.50" in o, "CNO and DNS record", o)
o=h.run("PC01",["ping -n 1 10.126.10.50"])
h.ok("Reply from 10.126.10.50" in o, "cluster IP answers", o)
# --- ⑤ file server role ---
o=h.run("NODE01",["Add-ClusterFileServerRole -Name FS-CL -Storage \"Cluster Disk 2\" -StaticAddress 10.126.10.51","New-Item -ItemType Directory -Path E:\\Shares\\Data",
  "New-SmbShare -Name Data -Path E:\\Shares\\Data -ScopeName FS-CL -FullAccess \"MINATO\\Domain Admins\" -ChangeAccess \"MINATO\\Domain Users\"","icacls E:\\Shares\\Data /grant \"MINATO\\Domain Users:(OI)(CI)M\"","Get-SmbShare -Name Data"])
h.ok("FS-CL NODE01    Online" in o and "Data FS-CL     E:\\Shares\\Data" in o, "FS-CL with scoped share", o)
o=h.run("NODE02",["Get-Volume","Test-Path E:\\Shares"])
h.ok("\nFalse" in o, "the data volume is only on the owner", o)
h.run("PC01",["logon MINATO\\tanaka"],["Mk#Pass2026"])
o=h.run("PC01",["Set-Content -Path \\\\FS-CL\\Data\\report.txt -Value 'Q3 report'","Get-ChildItem \\\\FS-CL\\Data","net view \\\\FS-CL","net view \\\\NODE01"])
h.ok("report.txt" in o and "Data        Disk" in o and "Data" not in o.split("net view \\\\NODE01")[1], "PC01 writes through \\\\FS-CL; the share is only under FS-CL", o)
# --- ⑥ planned move and failure ---
o=h.run("NODE01",["Move-ClusterGroup -Name FS-CL -Node NODE02","Get-ClusterGroup"])
o2=h.run("PC01",["Get-Content \\\\FS-CL\\Data\\report.txt"])
h.ok("FS-CL             NODE02    Online" in o and "Q3 report" in o2, "moved to NODE02, data follows", o+o2)
h.js("App.net.powerOff(__T.dev('NODE02').id), App.net.recompute(), 1")
o=h.run("NODE01",["Get-ClusterNode","Get-ClusterGroup","Get-WinEvent -LogName System -MaxEvents 3"])
o2=h.run("PC01",["Get-Content \\\\FS-CL\\Data\\report.txt"])
h.ok("NODE02 2  Down" in o and "FS-CL             NODE01    Online" in o and "1135" in o and "Q3 report" in o2, "NODE02 lost: FS-CL fails over to NODE01 (witness keeps quorum)", o+o2)
h.js("App.net.powerOn(__T.dev('NODE02').id), App.net.recompute(), 1")
o=h.run("NODE01",["Get-ClusterNode"])
o2=h.run("NODE02",["Get-IscsiSession | Select-Object TargetNodeAddress,IsPersistent","Get-Service ClusSvc"],fresh=True)
h.ok("NODE02 2  Up" in o and "True" in o2 and "Running" in o2, "NODE02 back: persistent iSCSI and cluster service", o+o2)
# --- quorum without a witness ---
o=h.run("NODE01",["Set-ClusterQuorum -NoWitness","Get-ClusterNode | Format-Table Name,State,DynamicWeight"])
h.ok("NODE01 Up    1" in o and "NODE02 Up    0" in o, "no witness: only one node keeps a vote", o)
h.js("App.net.powerOff(__T.dev('NODE01').id), App.net.recompute(), 1")
o=h.run("NODE02",["Get-ClusterGroup","Get-WinEvent -LogName System -MaxEvents 2"])
h.ok("not running" in o and "1177" in o, "the voting node lost: quorum lost, the cluster stops", o)
h.js("App.net.powerOn(__T.dev('NODE01').id), App.net.recompute(), 1")
o=h.run("NODE02",["Get-ClusterGroup"])
h.ok("Online" in o, "cluster back when NODE01 returns", o)
o=h.run("NODE02",["logon MINATO\\Administrator"],["P@ssw0rd"])
o=h.run("NODE02",["Set-ClusterQuorum -DiskWitness \"Cluster Disk 1\"","Get-ClusterQuorum"])
h.ok("MINATO-CL Cluster Disk 1" in o, "witness configured again", o)
h.done()
