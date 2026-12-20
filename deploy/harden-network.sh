#!/usr/bin/env bash
# Sunucunun (ve icindeki Docker konteynerlerinin) EV AGINDAKI cihazlara baglanmasini engeller.
# Sunucu ele gecirilse bile bilgisayariniza, telefonunuza, yaziciniza vb. ulasilamaz.
#
# Izin verilenler: internet, modeme DNS/DHCP istekleri, Docker'in kendi ic agi, Tailscale,
#                  ve disaridan gelen baglantilara (orn. SSH) verilen cevaplar.
# Engellenenler:   10.0.0.0/8, 192.168.0.0/16, 169.254.0.0/16, multicast ve IPv6 yerel (fc00::/7) adresler.
#
# Kullanim:
#   sudo ./harden-network.sh install   # kurallari uygular ve her acilista otomatik uygulanmasini saglar
#   sudo ./harden-network.sh apply     # kurallari sadece simdi uygular
#   sudo ./harden-network.sh status    # kurallari ve engellenen baglanti sayilarini gosterir
#   sudo ./harden-network.sh remove    # kurallari ve otomatik baslatmayi kaldirir
set -euo pipefail

CHAIN=DENTALPRO-LAN
SERVICE=/etc/systemd/system/dentalpro-lan-block.service
BLOCK4=(10.0.0.0/8 192.168.0.0/16 169.254.0.0/16 224.0.0.0/4)
BLOCK6=(fc00::/7)

[[ $EUID -eq 0 ]] || { echo "sudo ile calistirin." >&2; exit 1; }

attach() { # $1=iptables|ip6tables $2=ana zincir
  if $1 -n -L "$2" >/dev/null 2>&1; then
    $1 -C "$2" -j "$CHAIN" 2>/dev/null || $1 -I "$2" 1 -j "$CHAIN"
  fi
}
detach() {
  while $1 -C "$2" -j "$CHAIN" 2>/dev/null; do $1 -D "$2" -j "$CHAIN"; done
}

build_chain() { # $1=iptables|ip6tables
  local ipt=$1; shift
  $ipt -N "$CHAIN" 2>/dev/null || $ipt -F "$CHAIN"
  # Mevcut baglantilarin cevaplari (orn. bilgisayarinizdan acilan SSH oturumu)
  $ipt -A "$CHAIN" -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN
  # Kendi icindeki trafik: loopback, Docker agi, Tailscale
  $ipt -A "$CHAIN" -o lo -j RETURN
  $ipt -A "$CHAIN" -o docker0 -j RETURN
  $ipt -A "$CHAIN" -o br-+ -j RETURN
  $ipt -A "$CHAIN" -o tailscale0 -j RETURN
}

apply_rules() {
  local gw
  gw=$(ip -4 route show default 2>/dev/null | awk '{print $3; exit}')

  # --- IPv4 ---
  build_chain iptables
  if [[ -n "$gw" ]]; then
    # Modem: sadece DNS
    iptables -A "$CHAIN" -d "$gw" -p udp --dport 53 -j RETURN
    iptables -A "$CHAIN" -d "$gw" -p tcp --dport 53 -j RETURN
  fi
  # DHCP (IP adresi alabilmek icin)
  iptables -A "$CHAIN" -p udp --sport 68 --dport 67 -j RETURN
  for net in "${BLOCK4[@]}"; do
    iptables -A "$CHAIN" -d "$net" -m limit --limit 6/min -j LOG --log-prefix "DENTALPRO-LAN-BLOCK " --log-level 4
    iptables -A "$CHAIN" -d "$net" -j REJECT --reject-with icmp-admin-prohibited
  done
  attach iptables OUTPUT
  attach iptables DOCKER-USER

  # --- IPv6 ---
  if ip6tables -n -L OUTPUT >/dev/null 2>&1; then
    build_chain ip6tables
    for net in "${BLOCK6[@]}"; do
      ip6tables -A "$CHAIN" -d "$net" -p udp --dport 53 -j RETURN
      ip6tables -A "$CHAIN" -d "$net" -p tcp --dport 53 -j RETURN
      ip6tables -A "$CHAIN" -d "$net" -j REJECT --reject-with adm-prohibited
    done
    attach ip6tables OUTPUT
    attach ip6tables DOCKER-USER
  fi
  echo "Ev agi engeli uygulandi (modem: ${gw:-bulunamadi})."
}

remove_rules() {
  for ipt in iptables ip6tables; do
    detach $ipt OUTPUT 2>/dev/null || true
    detach $ipt DOCKER-USER 2>/dev/null || true
    $ipt -F "$CHAIN" 2>/dev/null || true
    $ipt -X "$CHAIN" 2>/dev/null || true
  done
}

case "${1:-}" in
  apply) apply_rules ;;
  install)
    install -m 0755 "$(readlink -f "$0")" /usr/local/sbin/dentalpro-lan-block
    cat > "$SERVICE" <<UNIT
[Unit]
Description=DentalPro: sunucunun ev agina erisimini engelle
Wants=network-online.target
After=network-online.target ufw.service docker.service
PartOf=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/local/sbin/dentalpro-lan-block apply

[Install]
WantedBy=multi-user.target docker.service
UNIT
    systemctl daemon-reload
    systemctl enable --now dentalpro-lan-block.service
    systemctl restart dentalpro-lan-block.service
    echo "Kuruldu: kurallar her acilista ve Docker her basladiginda yeniden uygulanacak."
    ;;
  status)
    iptables -n -v -L "$CHAIN" 2>/dev/null || echo "IPv4 kurallari yok."
    ip6tables -n -v -L "$CHAIN" 2>/dev/null || true
    ;;
  remove)
    systemctl disable --now dentalpro-lan-block.service 2>/dev/null || true
    rm -f "$SERVICE" /usr/local/sbin/dentalpro-lan-block
    systemctl daemon-reload 2>/dev/null || true
    remove_rules
    echo "Kurallar kaldirildi."
    ;;
  *) sed -n '2,14p' "$0"; exit 1 ;;
esac
