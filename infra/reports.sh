#!/bin/bash
# See and handle reported slips on the AWS server. Needs the AWS CLI, signed in with `aws login`.
#   npm run reports                          list them
#   npm run reports -- <id> dismiss          nothing wrong: forget the report
#   npm run reports -- <id> remove-slip      tear up the slip
#   npm run reports -- <id> delete-box       delete the whole box
set -euo pipefail
export AWS_REGION=eu-north-1 AWS_PAGER=""
call="curl -sS -H 'x-gossip-admin: 1' http://127.0.0.1:3002/"
if [ $# -gt 0 ]; then
  [[ $# -eq 2 && $1 =~ ^[A-Za-z0-9_-]+$ && $2 =~ ^(dismiss|remove-slip|delete-box)$ ]] || { sed -n '3,6s/^# *//p' "$0"; exit 2; }
  call="$call$1/$2 -X POST"
fi
instance=$(aws cloudformation describe-stacks --stack-name gossip-box-server --query "Stacks[0].Outputs[?OutputKey=='InstanceId'].OutputValue" --output text)
command=$(aws ssm send-command --instance-ids "$instance" --document-name AWS-RunShellScript --parameters "commands=[\"$call\"]" --query Command.CommandId --output text)
aws ssm wait command-executed --command-id "$command" --instance-id "$instance" || true
aws ssm get-command-invocation --command-id "$command" --instance-id "$instance" --query '[StandardOutputContent,StandardErrorContent]' --output text
