#!/bin/bash
# Puts the Gossip Box server on AWS, or updates it. Run with:  npm run deploy:server
# Needs the AWS CLI, signed in with `aws login`. Everyone reconnects by themselves after the short restart.
set -euo pipefail
cd "$(dirname "$0")/.."
export AWS_REGION=eu-north-1 AWS_PAGER=""
STACK=gossip-box-server

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT

echo "Packing the server…"
mkdir "$stage/server"
tar -cf - --exclude 'data.json*' --exclude node_modules -C server . | tar -xf - -C "$stage/server"
(cd "$stage/server" && npm install --omit=dev --ignore-scripts --no-audit --no-fund --silent)
COPYFILE_DISABLE=1 tar --no-xattrs -czf "$stage/server.tgz" -C "$stage/server" .

echo "Updating the AWS resources (the first time takes several minutes)…"
params=()
if ! aws cloudformation describe-stacks --stack-name "$STACK" >/dev/null 2>&1; then
  vpc=$(aws ec2 describe-vpcs --filters Name=is-default,Values=true --query 'Vpcs[0].VpcId' --output text)
  params=(--parameter-overrides
    "VpcId=$vpc"
    "SubnetId=$(aws ec2 describe-subnets --filters "Name=vpc-id,Values=$vpc" --query 'sort_by(Subnets,&AvailabilityZone)[0].SubnetId' --output text)"
    "CloudFrontPrefixListId=$(aws ec2 describe-managed-prefix-lists --filters Name=prefix-list-name,Values=com.amazonaws.global.cloudfront.origin-facing --query 'PrefixLists[0].PrefixListId' --output text)"
    "ImageId=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64 --query Parameter.Value --output text)")
fi
aws cloudformation deploy --stack-name "$STACK" --template-file infra/gossip-server.yaml \
  --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset --tags project=gossip-box ${params[@]+"${params[@]}"}

output() { aws cloudformation describe-stacks --stack-name "$STACK" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }
bucket=$(output Bucket)
instance=$(output InstanceId)

echo "Installing the new version…"
aws s3 cp --only-show-errors "$stage/server.tgz" "s3://$bucket/server/server.tgz"
for _ in $(seq 60); do
  [ "$(aws ssm describe-instance-information --filters "Key=InstanceIds,Values=$instance" --query 'InstanceInformationList[0].PingStatus' --output text)" = Online ] && break
  sleep 5
done
command=$(aws ssm send-command --instance-ids "$instance" --document-name AWS-RunShellScript \
  --parameters 'commands=["cloud-init status --wait >/dev/null || true","/usr/local/bin/gossip-update"]' --query Command.CommandId --output text)
for _ in 1 2 3; do aws ssm wait command-executed --command-id "$command" --instance-id "$instance" 2>/dev/null && break; done
result=$(aws ssm get-command-invocation --command-id "$command" --instance-id "$instance" --query '[Status,StandardOutputContent,StandardErrorContent]' --output text)
echo "$result"
[[ "$result" == Success* ]] || exit 1

echo "The server is live at $(output ServerUrl)"
