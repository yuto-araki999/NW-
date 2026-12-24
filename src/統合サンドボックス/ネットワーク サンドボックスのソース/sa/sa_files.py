"""お題 212・213 で使うファイルの中身（解答例・テンプレート・試験で共通）"""
VARS = """ansible_connection: ansible.netcommon.network_cli
ansible_network_os: cisco.ios.ios
ansible_user: netadmin
ansible_password: "{{ vault_netadmin_password }}"
vlans:
  - vlan_id: 10
    name: USERS
  - vlan_id: 30
    name: PRINTER
  - vlan_id: 50
    name: CAMERA
  - vlan_id: 99
    name: MGMT
"""

def acc(n, extra=None):
    ports = [("GigabitEthernet1/0/1", "PC%d" % n, 10), ("GigabitEthernet1/0/2", "PRINTER%d" % n, 30), ("GigabitEthernet1/0/3", "CAMERA%d" % n, 50)] + (extra or [])
    t = "ports:\n"
    for p, d, v in ports:
        t += "  - name: %s\n    description: %s\n" % (p, d)
    t += "access:\n"
    for p, d, v in ports:
        t += "  - name: %s\n    mode: access\n    access:\n      vlan: %d\n" % (p, v)
    return t

SAFE = """---
- name: 安全に変更を流す（VLAN とアクセスポート）
  hosts: switches
  gather_facts: false
  serial: 1
  max_fail_percentage: 0

  pre_tasks:
    - name: 事前確認 1 つながった機器の情報を読む
      cisco.ios.ios_facts:
        gather_subset: min

    - name: 事前確認 2 インベントリの名前の機器につながっているか
      ansible.builtin.assert:
        that:
          - ansible_net_hostname | lower == inventory_hostname
        fail_msg: "{{ inventory_hostname }} のはずが {{ ansible_net_hostname }} につながっています"

    - name: 事前確認 3 データの VLAN 番号が 2〜1001 か
      ansible.builtin.assert:
        that:
          - vlans | map(attribute='vlan_id') | min >= 2
          - vlans | map(attribute='vlan_id') | max <= 1001
        fail_msg: "使えない VLAN 番号がデータにあります"

    - name: 変更前の設定を backup/ に保存する
      cisco.ios.ios_config:
        backup: true
      changed_when: false

  tasks:
    - name: VLAN を足す・変える（消さない）
      cisco.ios.ios_vlans:
        config: "{{ vlans }}"
        state: merged
      register: r_vlans

    - name: ポートの説明
      cisco.ios.ios_interfaces:
        config: "{{ ports }}"
        state: merged
      register: r_ports
      when: ports is defined

    - name: ポートの VLAN
      cisco.ios.ios_l2_interfaces:
        config: "{{ access }}"
        state: merged
      register: r_access
      when: access is defined

    - name: 送ったコマンド（--check では送る予定のコマンド）
      ansible.builtin.debug:
        msg: "{{ r_vlans.commands + (r_ports.commands | default([])) + (r_access.commands | default([])) }}"

  post_tasks:
    - name: 事後確認 1 機器の VLAN を読む
      cisco.ios.ios_vlans:
        state: gathered
      register: now_vlans
      when: not ansible_check_mode

    - name: 事後確認 2 データの VLAN が機器にそろっているか
      ansible.builtin.assert:
        that:
          - want | difference(have) | length == 0
        fail_msg: "機器にない VLAN があります：{{ want | difference(have) }}"
      vars:
        want: "{{ vlans | map(attribute='vlan_id') | list }}"
        have: "{{ now_vlans.gathered | map(attribute='vlan_id') | list }}"
      when: not ansible_check_mode

    - name: 事後確認 3 機器のポートの VLAN を読む
      cisco.ios.ios_l2_interfaces:
        state: gathered
      register: now_access
      when: access is defined and not ansible_check_mode

    - name: 事後確認 4 データのポートが機器と同じか
      ansible.builtin.assert:
        that:
          - access | difference(now_access.gathered) | length == 0
        fail_msg: "データと違うポートがあります：{{ access | difference(now_access.gathered) }}"
      when: access is defined and not ansible_check_mode

    - name: 事後確認が通ったら設定を保存する
      cisco.ios.ios_config:
        save_when: modified
      when: not ansible_check_mode
"""

GITIGNORE = "*.retry\nbackups/\nbackup/\n"


def heredoc(path, text):
    return ["cat > %s <<'EOF'" % path] + text.rstrip("\n").split("\n") + ["EOF"]
