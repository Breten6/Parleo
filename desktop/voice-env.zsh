# Only enable the dedicated profile in the personal launchers.
if [[ -f private/voice-project && -x private/cloud-cli/google-cloud-sdk/bin/gcloud ]]; then
    export PARLEO_GOOGLE_PROJECT="$(cat private/voice-project)"
    export PARLEO_GCLOUD="$PWD/private/cloud-cli/google-cloud-sdk/bin/gcloud"
    export CLOUDSDK_CONFIG="$HOME/.config/parleo-gcloud"
    export CLOUDSDK_CORE_DISABLE_USAGE_REPORTING=true
fi
