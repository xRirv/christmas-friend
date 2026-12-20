#!/usr/bin/env bash
# Run in AWS CloudShell, after the EC2 server and the RDS database exist. Safe to run again.
# Gives the server a fixed address, creates the API Gateway, allows its URL in Cognito,
# then deploys the latest main branch to the server.
set -euo pipefail
export AWS_PAGER="" AWS_DEFAULT_REGION=ap-south-1
NAME=christmas-friend
REPO=https://github.com/xRirv/christmas-friend.git
COGNITO_POOL=ap-south-1_INfYBKwJq
COGNITO_CLIENT_ID=3s57gu593eophu1ldnanggri2u
COGNITO_DOMAIN=https://ap-south-1infybkwjq.auth.ap-south-1.amazoncognito.com
LOCAL_URL=http://localhost:5173/

echo "1/5 Server and database"
server=$(aws ec2 describe-instances --filters Name=tag:Name,Values=$NAME Name=instance-state-name,Values=running \
  --query 'Reservations[].Instances[].InstanceId' --output text)
[ "$(wc -w <<<"$server")" -eq 1 ] || { echo "Expected one running server called $NAME, found: ${server:-none}"; exit 1; }
aws rds wait db-instance-available --db-instance-identifier $NAME
db_host=$(aws rds describe-db-instances --db-instance-identifier $NAME --query 'DBInstances[0].Endpoint.Address' --output text)

echo "2/5 Fixed address"
ip=$(aws ec2 describe-addresses --filters Name=tag:Name,Values=$NAME --query 'Addresses[0].PublicIp' --output text)
if [ "$ip" = None ]; then
  ip=$(aws ec2 allocate-address --query PublicIp --output text \
    --tag-specifications "ResourceType=elastic-ip,Tags=[{Key=Name,Value=$NAME}]")
fi
allocation=$(aws ec2 describe-addresses --public-ips "$ip" --query 'Addresses[0].AllocationId' --output text)
aws ec2 associate-address --instance-id "$server" --allocation-id "$allocation" --query AssociationId --output text

echo "3/5 API Gateway"
origin_secret=$(aws ssm get-parameter --with-decryption --name /$NAME/origin-secret --query Parameter.Value --output text)
# Forwards every path as it is, plus the header that proves the request came through the gateway.
mapping=$(printf '{"overwrite:path":"$request.path","overwrite:header.X-Origin-Verify":"%s"}' "$origin_secret")
api=$(aws apigatewayv2 get-apis --query "Items[?Name=='$NAME'].ApiId | [0]" --output text)
if [ "$api" = None ]; then
  api=$(aws apigatewayv2 create-api --name $NAME --protocol-type HTTP --query ApiId --output text)
fi
integration=$(aws apigatewayv2 get-integrations --api-id "$api" --query 'Items[0].IntegrationId' --output text)
if [ "$integration" = None ]; then
  integration=$(aws apigatewayv2 create-integration --api-id "$api" --integration-type HTTP_PROXY \
    --integration-method ANY --integration-uri "http://$ip" --payload-format-version 1.0 \
    --request-parameters "$mapping" --query IntegrationId --output text)
fi
if [ "$(aws apigatewayv2 get-routes --api-id "$api" --query 'length(Items)')" = 0 ]; then
  aws apigatewayv2 create-route --api-id "$api" --route-key '$default' --target "integrations/$integration" \
    --query RouteId --output text
fi
throttle=ThrottlingBurstLimit=50,ThrottlingRateLimit=20
if [ "$(aws apigatewayv2 get-stages --api-id "$api" --query 'length(Items)')" = 0 ]; then
  aws apigatewayv2 create-stage --api-id "$api" --stage-name '$default' --auto-deploy \
    --default-route-settings $throttle --query StageName --output text
fi
url=$(aws apigatewayv2 get-api --api-id "$api" --query ApiEndpoint --output text)

echo "4/5 Cognito return addresses"
# This call resets any setting left out, so it sends back the current ones. AWS returns extra
# fields that it does not accept as input, hence the list.
aws cognito-idp describe-user-pool-client --user-pool-id $COGNITO_POOL --client-id $COGNITO_CLIENT_ID \
  --query UserPoolClient --output json |
  jq --arg local "$LOCAL_URL" --arg live "$url/" \
    'with_entries(select(.key | IN("UserPoolId", "ClientId", "ClientName", "RefreshTokenValidity",
       "AccessTokenValidity", "IdTokenValidity", "TokenValidityUnits", "ReadAttributes", "WriteAttributes",
       "ExplicitAuthFlows", "SupportedIdentityProviders", "DefaultRedirectURI", "AllowedOAuthFlows",
       "AllowedOAuthScopes", "AllowedOAuthFlowsUserPoolClient", "AnalyticsConfiguration",
       "PreventUserExistenceErrors", "EnableTokenRevocation", "EnablePropagateAdditionalUserContextData",
       "AuthSessionValidity", "RefreshTokenRotation")))
     | .CallbackURLs = [$local, $live] | .LogoutURLs = [$local, $live]' \
  > /tmp/client.json
aws cognito-idp update-user-pool-client --cli-input-json file:///tmp/client.json \
  --query UserPoolClient.CallbackURLs --output text

echo "5/5 Building and starting the app on the server (about 5 to 10 minutes)"
script="set -e
dnf install -y -q git
if [ -d /opt/$NAME ]; then git -C /opt/$NAME fetch -q origin main && git -C /opt/$NAME reset -q --hard origin/main
else git clone -q $REPO /opt/$NAME; fi
export PUBLIC_URL=$url DB_HOST=$db_host COGNITO_POOL=$COGNITO_POOL COGNITO_CLIENT_ID=$COGNITO_CLIENT_ID COGNITO_DOMAIN=$COGNITO_DOMAIN
bash /opt/$NAME/infra/aws/server-deploy.sh"
params=$(jq -n --arg s "$script" '{commands: [$s], executionTimeout: ["1800"]}')
command=$(aws ssm send-command --instance-ids "$server" --document-name AWS-RunShellScript \
  --parameters "$params" --query Command.CommandId --output text)
while :; do
  sleep 10
  state=$(aws ssm get-command-invocation --command-id "$command" --instance-id "$server" --query Status --output text)
  case $state in Pending|InProgress|Delayed) printf . ;; *) break ;; esac
done
echo
aws ssm get-command-invocation --command-id "$command" --instance-id "$server" \
  --query '[StandardOutputContent, StandardErrorContent]' --output text | tail -n 25
[ "$state" = Success ] || { echo "DEPLOY FAILED ($state)"; exit 1; }
echo "LIVE: $url"
