#!/usr/bin/env bash
set -euo pipefail

OSSEC_CONF="/var/ossec/etc/ossec.conf"
CONFIG_CHANGED=0

if [[ $EUID -ne 0 ]]; then
  echo "Please run as root (sudo $0)" >&2
  exit 1
fi

log() { echo -e "\n[*] $*"; }

install_agent() {
  if command -v apt-get >/dev/null 2>&1; then
    log "Detected apt-based system"
    export DEBIAN_FRONTEND=noninteractive
    apt-get update -y
    apt-get install -y curl gnupg apt-transport-https ca-certificates
    curl -fsSL https://packages.wazuh.com/key/GPG-KEY-WAZUH \
      | gpg --no-default-keyring --keyring gnupg-ring:/usr/share/keyrings/wazuh.gpg --import
    chmod 644 /usr/share/keyrings/wazuh.gpg
    echo "deb [signed-by=/usr/share/keyrings/wazuh.gpg] https://packages.wazuh.com/4.x/apt/ stable main" \
> /etc/apt/sources.list.d/wazuh.list
    apt-get update -y
    apt-get install -y wazuh-agent
  elif command -v dnf >/dev/null 2>&1 || command -v yum >/dev/null 2>&1; then
    log "Detected rpm-based system"
    PM=$(command -v dnf || command -v yum)
    rpm --import https://packages.wazuh.com/key/GPG-KEY-WAZUH
    cat > /etc/yum.repos.d/wazuh.repo <<'REPO'
[wazuh]
gpgcheck=1
gpgkey=https://packages.wazuh.com/key/GPG-KEY-WAZUH
enabled=1
name=EL-$releasever - Wazuh
baseurl=https://packages.wazuh.com/4.x/yum/
protect=1
REPO
    "$PM" install -y wazuh-agent
  else
    echo "Unsupported package manager (need apt, dnf or yum)." >&2
    exit 1
  fi
}

write_config() {
  local tmp
  tmp=$(mktemp)
  cat > "$tmp" <<'CONF'
<ossec_config>
  <client>
    <server>
      <address>127.0.0.1</address>
      <port>1517</port>
      <protocol>tcp</protocol>
    </server>
    <enrollment>
      <enabled>yes</enabled>
      <manager_address>127.0.0.1</manager_address>
      <port>1518</port>
    </enrollment>
  </client>

  <labels>
    <label key="auth_token">{{AUTH_TOKEN}}</label>
  </labels>

  <localfile>
    <log_format>syslog</log_format>
    <location>/var/log/auth.log</location>
  </localfile>

  <localfile>
    <log_format>syslog</log_format>
    <location>/var/log/kern.log</location>
  </localfile>
</ossec_config>
CONF

  if [[ -f "$OSSEC_CONF" ]] && cmp -s "$tmp" "$OSSEC_CONF"; then
    log "Config already up to date, leaving it unchanged"
    rm -f "$tmp"
    return
  fi

  log "Backing up and writing $OSSEC_CONF"
  if [[ -f "$OSSEC_CONF" ]]; then
    cp -a "$OSSEC_CONF" "${OSSEC_CONF}.bak.$(date +%Y%m%d%H%M%S)"
  fi
  install -m 640 "$tmp" "$OSSEC_CONF"
  rm -f "$tmp"
  chown root:wazuh "$OSSEC_CONF" 2>/dev/null || true
  CONFIG_CHANGED=1
}

start_agent() {
  systemctl daemon-reload
  systemctl enable wazuh-agent
  if [[ $CONFIG_CHANGED -eq 1 ]] || ! systemctl is-active --quiet wazuh-agent; then
    log "Starting/restarting wazuh-agent"
    systemctl restart wazuh-agent
  else
    log "wazuh-agent already running with current config, no restart needed"
  fi
  sleep 3
  systemctl --no-pager status wazuh-agent || true
}

if [[ -x /var/ossec/bin/wazuh-control ]]; then
  log "wazuh-agent already installed, skipping installation"
else
  install_agent
fi

write_config
start_agent

log "Done. Check logs with: tail -f /var/ossec/logs/ossec.log"