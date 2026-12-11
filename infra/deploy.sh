#!/usr/bin/env bash
# Deploys the yatra backend with plain AWS CLI (no SAM CLI needed).
# Usage:  cp params.example.env params.env   # fill it in once
#         ./deploy.sh
set -euo pipefail
cd "$(dirname "$0")"

STACK="${STACK:-iskcon-yatra}"
REGION="${AWS_REGION:-ap-south-1}"
[ -f params.env ] || { echo "Create infra/params.env from params.example.env first."; exit 1; }

ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
BUCKET="${ARTIFACT_BUCKET:-iskcon-yatra-artifacts-$ACCOUNT-$REGION}"
if ! aws s3api head-bucket --bucket "$BUCKET" 2>/dev/null; then
  aws s3 mb "s3://$BUCKET" --region "$REGION"
  aws s3api put-public-access-block --bucket "$BUCKET" \
    --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
fi

# params.env holds Key=Value lines; blank lines and # comments are skipped.
PARAMS=()
while IFS= read -r line || [ -n "$line" ]; do
  line="${line%$'\r'}"
  [[ -z "$line" || "$line" == \#* ]] && continue
  PARAMS+=("$line")
done < params.env

aws cloudformation package --region "$REGION" --template-file template.yaml \
  --s3-bucket "$BUCKET" --output-template-file packaged.yaml
aws cloudformation deploy --region "$REGION" --stack-name "$STACK" --template-file packaged.yaml \
  --capabilities CAPABILITY_IAM CAPABILITY_AUTO_EXPAND --no-fail-on-empty-changeset \
  --parameter-overrides "${PARAMS[@]}"

echo
echo "API URL (put this in VITE_YATRA_API_URL):"
aws cloudformation describe-stacks --region "$REGION" --stack-name "$STACK" \
  --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" --output text
