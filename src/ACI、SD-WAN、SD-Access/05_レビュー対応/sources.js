// 出典・参考資料(シリーズごと)。確認日:2026-12-13(ページが開けること・題名・対象の版を確認)
const CHECKED = '2026-12-13';
module.exports = {
  CHECKED,
  ACI: {
    target: 'APIC 6.1(x)(スイッチは ACI モードの NX-OS 16.1(x))',
    items: [
      { name: 'Cisco APIC Release Notes, Release 6.1(4)', ver: '6.1(4)', url: 'https://www.cisco.com/c/en/us/td/docs/dcn/aci/apic/6x/release-notes/cisco-apic-release-notes-614.html' },
      { name: 'Cisco APIC Basic Configuration Guide, Release 6.1(x)', ver: '6.1(x)', url: 'https://www.cisco.com/c/en/us/td/docs/dcn/aci/apic/6x/basic-configuration/cisco-apic-basic-configuration-guide-61x.html' },
      { name: 'Cisco APIC Security Configuration Guide, Release 6.1(x) ― Security Policies', ver: '6.1(x)', url: 'https://www.cisco.com/c/en/us/td/docs/dcn/aci/apic/6x/security-configuration/cisco-apic-security-configuration-guide-61x/security-policies-61x.html' },
      { name: 'Cisco APIC Layer 3 Networking Configuration Guide, Release 6.1(x)', ver: '6.1(x)', url: 'https://www.cisco.com/c/en/us/td/docs/dcn/aci/apic/6x/l3-configuration/cisco-apic-layer-3-networking-configuration-guide-61x/new-and-changed-information-61x.html' },
      { name: 'Cisco ACI Contract Guide White Paper(VRF の既定は Enforced)', ver: '版の指定なし', url: 'https://www.cisco.com/c/en/us/solutions/collateral/data-center-virtualization/application-centric-infrastructure/white-paper-c11-743951.html' },
      { name: 'Cisco Application Centric Infrastructure (ACI) Design Guide', ver: '版の指定なし', url: 'https://www.cisco.com/c/en/us/td/docs/dcn/whitepapers/cisco-application-centric-infrastructure-design-guide.html' },
    ],
  },
  'SD-WAN': {
    target: 'Catalyst SD-WAN 20.15(コントローラー)/ IOS XE Catalyst SD-WAN 17.15(エッジ)',
    items: [
      { name: 'Release Notes for Cisco Catalyst SD-WAN Control Components Release 20.15.x', ver: '20.15.x', url: 'https://www.cisco.com/c/en/us/td/docs/routers/sdwan/release/notes/20-15/rel-notes-controllers-20-15.html' },
      { name: 'Release Notes for Cisco IOS XE Catalyst SD-WAN Devices, Release 17.15.x', ver: '17.15.x', url: 'https://www.cisco.com/c/en/us/td/docs/routers/sdwan/release/notes/17-15/sd-wan-rel-notes-xe-17-15.html' },
      { name: 'Control Components Compatibility Matrix and Recommended Computing Resources(20.15.x)', ver: '20.15.x', url: 'https://www.cisco.com/c/en/us/td/docs/routers/sdwan/release/notes/compatibility-and-server-recommendations/ch-server-recs-20-15-combined.html' },
      { name: 'Cisco Catalyst SD-WAN Getting Started Guide ― Overlay Network Bring-Up Process', ver: 'IOS XE Catalyst SD-WAN 17.x', url: 'https://www.cisco.com/c/en/us/td/docs/routers/sdwan/configuration/sdwan-xe-gs-book/cisco-sd-wan-overlay-network-bringup.html' },
      { name: 'Configuration Groups Reference Guide ― Using Configuration Groups', ver: 'Manager 20.15 以降', url: 'https://www.cisco.com/c/en/us/td/docs/routers/sdwan/configuration/config-groups/configuration-group-guide/using-configuration-groups.html' },
      { name: 'Cisco Catalyst SD-WAN Design Guide(CVD)', ver: '版の指定なし', url: 'https://www.cisco.com/c/en/us/td/docs/solutions/CVD/SDWAN/cisco-sdwan-design-guide.html' },
      { name: 'Cisco SD-WAN: Application-Aware Routing Deployment Guide(CVD)', ver: '版の指定なし', url: 'https://www.cisco.com/c/en/us/td/docs/solutions/CVD/SDWAN/cisco-sdwan-application-aware-routing-deploy-guide.html' },
    ],
  },
  'SD-Access': {
    target: 'Catalyst Center 2.3.7(2.3.7.6)/ ISE 3.3 / Catalyst 9000(IOS XE)',
    items: [
      { name: 'Release Notes for Cisco Catalyst Center, Release 2.3.7.x', ver: '2.3.7.x(2.3.7.6 を含む)', url: 'https://www.cisco.com/c/en/us/td/docs/cloud-systems-management/network-automation-and-management/catalyst-center/2-3-7/release_notes/b_cisco_catalyst_center_237_release_notes.html' },
      { name: 'Cisco Catalyst Center User Guide, Release 2.3.7.x', ver: '2.3.7.x', url: 'https://www.cisco.com/c/en/us/td/docs/cloud-systems-management/network-automation-and-management/catalyst-center/2-3-7/user_guide/b_cisco_catalyst_center_user_guide_237/m_user_guide_new_and_changed_info_237.html' },
      { name: 'User Guide 2.3.7.x ― Provision SD-Access LISP Fabric Network(PDF)', ver: '2.3.7.x', url: 'https://www.cisco.com/c/en/us/td/docs/cloud-systems-management/network-automation-and-management/catalyst-center/2-3-7/user_guide/b_cisco_catalyst_center_user_guide_237/b_cisco_dna_center_ug_2_3_7_chapter_01110.pdf' },
      { name: 'Cisco SD-Access Solution Design Guide(CVD)', ver: '版の指定なし', url: 'https://www.cisco.com/c/en/us/td/docs/solutions/CVD/Campus/cisco-sda-design-guide.html' },
      { name: 'Cisco Identity Services Engine Release Notes, Release 3.3', ver: 'ISE 3.3', url: 'https://www.cisco.com/c/en/us/td/docs/security/ise/3-3/release_notes/b_ise_33_RN.html' },
      { name: 'Cisco ISE Administrator Guide, Release 3.3', ver: 'ISE 3.3', url: 'https://www.cisco.com/c/en/us/td/docs/security/ise/3-3/admin_guide/b_ise_admin_3_3.html' },
      { name: 'Cisco Catalyst Center を使用した Cisco SD-Access の展開(Validated Profile・日本語)', ver: '版の指定なし', url: 'https://www.cisco.com/c/ja_jp/td/docs/cloud-systems-management/network-automation-and-management/catalyst-center/cisco-validated-solution-profiles/validated-profile-sda-deployment.html' },
    ],
  },
};
