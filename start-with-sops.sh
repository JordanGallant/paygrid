#!/bin/bash
# Auto-generated. Decrypts .env.local.enc into env, then exec's the service.
set -e
set -a
source <(sops --input-type dotenv --output-type dotenv --decrypt /root/Cybertwin/assfront-next/.env.local.enc)
set +a
exec npm start
