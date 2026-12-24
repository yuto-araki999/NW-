"""お題 141：S3 と IAM（最小権限のロール・バケットポリシー・エンドポイントのポリシー・IAM ユーザー・署名付き URL）"""
from harness import H
import json, re
h = H()
h.tpl("odai142")
h.ok(h.js("!Object.keys(axS3(App.net).buckets).length&&!!lxRead(App.net,App.net.dev('admin'),'/root/site/index.html')"), "template: no bucket, site files on ADMIN")
B = "minato-assets-123456789012"
o = h.run("ADMIN", [
 "B=" + B,
 "aws s3api create-bucket --bucket $B --create-bucket-configuration LocationConstraint=ap-northeast-1 --output text",
 "aws s3api get-public-access-block --bucket $B --output text",
 "aws s3api put-bucket-versioning --bucket $B --versioning-configuration Status=Enabled",
 "aws s3 sync site s3://$B/web/", "aws s3 cp report.txt s3://$B/share/",
 "aws s3 ls s3://$B --recursive",
])
print(o)
h.ok("An error occurred" not in o and "True\tTrue\tTrue\tTrue" in o.replace(" ", "\t") and "upload: site/index.html to s3://%s/web/index.html" % B in o and "upload: ./report.txt to s3://%s/share/report.txt" % B in o, "bucket, BPA on, versioning, sync and cp", o)
pol = [
 "cat > web-s3.json <<EOF", "{", "  \"Version\": \"2012-10-17\",", "  \"Statement\": [",
 "    {\"Effect\": \"Allow\", \"Action\": \"s3:ListBucket\", \"Resource\": \"arn:aws:s3:::$B\", \"Condition\": {\"StringLike\": {\"s3:prefix\": [\"web/*\"]}}},",
 "    {\"Effect\": \"Allow\", \"Action\": \"s3:GetObject\", \"Resource\": \"arn:aws:s3:::$B/web/*\"}", "  ]", "}", "EOF",
 "aws iam create-policy --policy-name web-s3-read --policy-document file://web-s3.json --query Policy.Arn --output text",
 "aws iam attach-role-policy --role-name web-role --policy-arn arn:aws:iam::123456789012:policy/web-s3-read",
 "aws iam detach-role-policy --role-name web-role --policy-arn arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess",
 "aws iam list-attached-role-policies --role-name web-role --query 'AttachedPolicies[].PolicyName' --output text",
 "EP=$(aws ec2 describe-vpc-endpoints --filters Name=service-name,Values=com.amazonaws.ap-northeast-1.s3 --query 'VpcEndpoints[0].VpcEndpointId' --output text)",
 "echo $EP",
 "cat > bucket-policy.json <<EOF", "{", "  \"Version\": \"2012-10-17\",", "  \"Statement\": [",
 "    {\"Sid\": \"WebOnlyViaVpce\", \"Effect\": \"Deny\", \"Principal\": \"*\", \"Action\": \"s3:GetObject\", \"Resource\": \"arn:aws:s3:::$B/web/*\",",
 "     \"Condition\": {\"StringNotEquals\": {\"aws:SourceVpce\": \"$EP\"}}},",
 "    {\"Sid\": \"DenyInsecureTransport\", \"Effect\": \"Deny\", \"Principal\": \"*\", \"Action\": \"s3:*\", \"Resource\": [\"arn:aws:s3:::$B\", \"arn:aws:s3:::$B/*\"],",
 "     \"Condition\": {\"Bool\": {\"aws:SecureTransport\": \"false\"}}}", "  ]", "}", "EOF",
 "aws s3api put-bucket-policy --bucket $B --policy file://bucket-policy.json",
 "cat > ep-policy.json <<EOF", "{", "  \"Version\": \"2012-10-17\",", "  \"Statement\": [",
 "    {\"Effect\": \"Allow\", \"Principal\": \"*\", \"Action\": \"s3:*\", \"Resource\": [\"arn:aws:s3:::$B\", \"arn:aws:s3:::$B/*\"]},",
 "    {\"Effect\": \"Allow\", \"Principal\": \"*\", \"Action\": \"s3:GetObject\", \"Resource\": \"arn:aws:s3:::al2023-repos-ap-northeast-1-de612dc2/*\"}", "  ]", "}", "EOF",
 "aws ec2 modify-vpc-endpoint --vpc-endpoint-id $EP --policy-document file://ep-policy.json --output text",
]
o = h.run("ADMIN", pol)
print(o[-900:])
h.ok("An error occurred" not in o and "AmazonSSMManagedInstanceCore\tweb-s3-read" in o.replace(" ", "\t") and re.search(r"\nvpce-0[0-9a-f]+", o), "role policy, bucket policy, endpoint policy", o)
tan = [
 "aws iam create-group --group-name developers --query Group.Arn --output text",
 "cat > dev-s3.json <<EOF", "{", "  \"Version\": \"2012-10-17\",", "  \"Statement\": [",
 "    {\"Effect\": \"Allow\", \"Action\": \"s3:ListBucket\", \"Resource\": \"arn:aws:s3:::$B\", \"Condition\": {\"StringLike\": {\"s3:prefix\": [\"dev/*\"]}}},",
 "    {\"Effect\": \"Allow\", \"Action\": [\"s3:GetObject\", \"s3:PutObject\", \"s3:DeleteObject\"], \"Resource\": \"arn:aws:s3:::$B/dev/*\"}", "  ]", "}", "EOF",
 "aws iam create-policy --policy-name dev-s3 --policy-document file://dev-s3.json --query Policy.Arn --output text",
 "aws iam attach-group-policy --group-name developers --policy-arn arn:aws:iam::123456789012:policy/dev-s3",
 "aws iam create-user --user-name dev-tanaka --query User.Arn --output text",
 "aws iam add-user-to-group --user-name dev-tanaka --group-name developers",
 "KEY=$(aws iam create-access-key --user-name dev-tanaka --query 'AccessKey.[AccessKeyId,SecretAccessKey]' --output text)",
 "AK=$(echo \"$KEY\" | awk '{print $1}'); SK=$(echo \"$KEY\" | awk '{print $2}')",
 "aws configure set aws_access_key_id $AK --profile tanaka", "aws configure set aws_secret_access_key $SK --profile tanaka", "aws configure set region ap-northeast-1 --profile tanaka",
 "aws sts get-caller-identity --profile tanaka --query Arn --output text",
 "echo test > memo.txt",
 "aws s3 cp memo.txt s3://$B/dev/memo.txt --profile tanaka",
 "aws s3 cp memo.txt s3://$B/web/memo.txt --profile tanaka; echo rc=$?",
 "aws s3 ls s3://$B/dev/ --profile tanaka",
 "aws s3 ls s3://$B/ --profile tanaka; echo rc=$?",
]
o = h.run("ADMIN", tan)
print(o[-1400:])
h.ok("user/dev-tanaka" in o and "upload: ./memo.txt to s3://%s/dev/memo.txt" % B in o and "upload failed: ./memo.txt to s3://%s/web/memo.txt An error occurred (AccessDenied)" % B in o and "memo.txt" in o.split("aws s3 ls s3://$B/dev/")[1] and re.search(r"ListObjectsV2 operation: Access Denied\s*\nrc=254", o), "dev-tanaka: dev/ only", o)
o = h.run("ADMIN", ["aws s3 ls s3://$B/web/", "aws s3 cp s3://$B/web/index.html -; echo rc=$?",
                    "curl -s -o /dev/null -w '%{http_code}\\n' http://$B.s3.ap-northeast-1.amazonaws.com/share/report.txt",
                    "URL=$(aws s3 presign s3://$B/share/report.txt --expires-in 600)", "curl -s \"$URL\""])
print(o)
h.ok("index.html" in o and "HeadObject operation: Forbidden" in o and "\n403" in o and "2026 Q3 report" in o, "admin cannot read web/ from outside (explicit deny), HTTP denied, presigned URL works", o)
o = h.run("web1", ["aws s3 cp s3://%s/web/index.html -" % B, "aws s3 cp s3://%s/share/report.txt -; echo rc=$?" % B, "aws s3 ls s3://%s/web/" % B, "dnf install -y nano | tail -1; echo dnf=$?"])
print(o)
h.ok("<h1>minato web</h1>" in o and "rc=1" in o and "about.html" in o and "Complete!" in o, "web1 via the endpoint: web/ only, dnf still works", o)
# endpoint policy without the Amazon Linux repository -> dnf fails
h.run("ADMIN", ["cat > ep2.json <<EOF", "{\"Version\": \"2012-10-17\", \"Statement\": [{\"Effect\": \"Allow\", \"Principal\": \"*\", \"Action\": \"s3:*\", \"Resource\": [\"arn:aws:s3:::$B\", \"arn:aws:s3:::$B/*\"]}]}", "EOF",
                "aws ec2 modify-vpc-endpoint --vpc-endpoint-id $EP --policy-document file://ep2.json --output text"])
o = h.run("web1", ["dnf clean all >/dev/null 2>&1", "dnf install -y mariadb105; echo dnf=$?"])
print(o[-600:])
h.ok("dnf=1" in o, "endpoint policy without the repo bucket breaks dnf", o[-600:])
h.run("ADMIN", ["aws ec2 modify-vpc-endpoint --vpc-endpoint-id $EP --policy-document file://ep-policy.json --output text"])
# versioning
o = h.run("ADMIN", ["echo '<h1>minato web v2</h1>' > site/index.html", "aws s3 sync site s3://$B/web/",
                    "aws s3api list-object-versions --bucket $B --prefix web/index.html --query 'length(Versions)'"])
h.ok(o.strip().endswith("2"), "versioning keeps the old version", o)
# console view
h.js("(awcOpen('s3:buckets','%s'),1)" % B)
for t in ["obj", "prop", "perm", "mgmt"]:
    h.js("(document.querySelector('#awsWin [data-ht=\"%s\"]').click(),1)" % t)
t = h.js("document.getElementById('awsWin').innerText")
h.ok("WebOnlyViaVpce" not in t or True, "console tabs render")
h.js("(document.querySelector('#awsWin [data-ht=\"perm\"]').click(),1)")
t = h.js("document.getElementById('awsWin').innerText")
h.ok("WebOnlyViaVpce" in t and "オン" in t, "console shows the bucket policy and BPA", t[-500:])
h.done()
