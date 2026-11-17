/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * System Catalog Data Model
 */

window.POUCHEN_CATEGORIES = [
  { id: 'all', key: 'category.all' },
  { id: 'erp', key: 'category.erp' },
  { id: 'mes', key: 'category.mes' },
  { id: 'quality', key: 'category.quality' },
  { id: 'warehouse', key: 'category.warehouse' },
  { id: 'hr', key: 'category.hr' },
  { id: 'reporting', key: 'category.reporting' },
  { id: 'collaboration', key: 'category.collaboration' },
  { id: 'infrastructure', key: 'category.infrastructure' }
];

window.POUCHEN_TAGS = [
  { id: 'all-factories', key: 'tag.all-factories' },
  { id: 'b150', key: 'tag.b150' },
  { id: 'b160', key: 'tag.b160' },
  { id: 'prd', key: 'tag.prd' },
  { id: 'qas', key: 'tag.qas' },
  { id: 'dev', key: 'tag.dev' },
  { id: 'mobile', key: 'tag.mobile' },
  { id: 'restricted', key: 'tag.restricted' }
];

window.POUCHEN_SYSTEMS = [
  {
    id: 'sap-erp-prd',
    name: {
      en: 'SAP ERP (PRD)',
      my: 'SAP ERP (PRD စနစ်)',
      'zh-TW': 'SAP ERP（正式環境）'
    },
    description: {
      en: 'Core enterprise resource planning for finance, procurement, costing, and materials across all Myanmar plants.',
      my: 'မြန်မာနိုင်ငံရှိ စက်ရုံအားလုံးအတွက် ဘဏ္ဍာရေး၊ ဝယ်ယူရေး၊ ကုန်ကျစရိတ်နှင့် ကုန်ကြမ်းစီမံခန့်ခွဲမှု အဓိက ERP စနစ်။',
      'zh-TW': '全廠區核心企業資源規劃系統，涵蓋財務會計、採購、成本及物料管理。'
    },
    url: 'https://erp.pouchen.internal:8443/sap/bc/gui/sap/its/webgui',
    category: 'erp',
    tags: ['prd', 'all-factories'],
    status: 'active',
    icon: 'erp',
    addedAt: '2026-01-10'
  },
  {
    id: 'sap-erp-qas',
    name: {
      en: 'SAP ERP (QAS)',
      my: 'SAP ERP (QAS စမ်းသပ်မှု)',
      'zh-TW': 'SAP ERP（測試與培訓）'
    },
    description: {
      en: 'Quality assurance, UAT, and user training environment for SAP ERP configurations and custom reports.',
      my: 'SAP ERP ပြင်ဆင်ချက်များနှင့် အစီရင်ခံစာများအတွက် စမ်းသပ်ခြင်းနှင့် ဝန်ထမ်းသင်တန်းပေးသည့် စနစ်။',
      'zh-TW': 'SAP ERP 品質驗證、UAT 測試與同仁操作培訓專用環境。'
    },
    url: 'https://erpqas.pouchen.internal:8443/sap/bc/gui/sap/its/webgui',
    category: 'erp',
    tags: ['qas', 'all-factories'],
    status: 'active',
    icon: 'erp',
    addedAt: '2026-01-10'
  },
  {
    id: 'mes-shoeworks',
    name: {
      en: 'MES Shoeworks Production',
      my: 'MES Shoeworks ထုတ်လုပ်မှုစနစ်',
      'zh-TW': 'MES Shoeworks 製造執行系統'
    },
    description: {
      en: 'Shop-floor manufacturing execution system tracking cutting, stitching, assembly, and real-time line output.',
      my: 'ညှပ်ခြင်း၊ ချုပ်ခြင်း၊ တပ်ဆင်ခြင်းနှင့် ထုတ်လုပ်မှုလိုင်း အထွက်နှုန်းများကို အချိန်နှင့်တပြေးညီ ခြေရာခံသော MES စနစ်။',
      'zh-TW': '現場製造執行系統，即時追蹤裁斷、針車、成型組裝及產線即時產出。'
    },
    url: 'https://mes.pouchen.internal/shoeworks',
    category: 'mes',
    tags: ['prd', 'b150', 'b160'],
    status: 'active',
    icon: 'mes',
    addedAt: '2026-01-12'
  },
  {
    id: 'spc-quality',
    name: {
      en: 'SPC Realtime Quality Dashboard',
      my: 'SPC အရည်အသွေး စောင့်ကြည့်စနစ်',
      'zh-TW': 'SPC 即時品質統計看板'
    },
    description: {
      en: 'Statistical process control monitoring inline A-grade defect rates, audit findings, and laboratory test results.',
      my: 'ထုတ်လုပ်မှုလိုင်း ချို့ယွင်းချက်နှုန်းထားများ၊ စစ်ဆေးမှုရလဒ်များနှင့် ဓာတ်ခွဲခန်းစစ်ဆေးချက်များကို စောင့်ကြည့်သော စနစ်။',
      'zh-TW': '統計製程管制系統，即時監控現場 A 級不良率、巡檢缺失及物性實驗室檢測數據。'
    },
    url: 'https://spc.pouchen.internal/dashboard',
    category: 'quality',
    tags: ['prd', 'b150', 'b160', 'mobile'],
    status: 'active',
    icon: 'quality',
    addedAt: '2026-01-15'
  },
  {
    id: 'wms-raw',
    name: {
      en: 'WMS Raw Material Warehouse',
      my: 'WMS ကုန်ကြမ်းဂိုဒေါင် စနစ်',
      'zh-TW': 'WMS 原物料倉儲管理系統'
    },
    description: {
      en: 'Barcode scanning, bin location allocation, fabric lot inspection, and dispatch to cutting workshops.',
      my: 'ဘားကုဒ်ဖတ်ခြင်း၊ နေရာချထားခြင်း၊ အထည်လိပ် စစ်ဆေးခြင်းနှင့် ညှပ်လုပ်ငန်းခွင်သို့ ထုတ်ပေးခြင်း စီမံခန့်ခွဲမှု။',
      'zh-TW': '原物料條碼刷讀入庫、儲位分派、皮革布料批號檢驗及發料至裁斷車間。'
    },
    url: 'https://wms.pouchen.internal/raw-materials',
    category: 'warehouse',
    tags: ['prd', 'b150', 'b160'],
    status: 'active',
    icon: 'warehouse',
    addedAt: '2026-01-18'
  },
  {
    id: 'wms-fg',
    name: {
      en: 'WMS Finished Goods & Shipping',
      my: 'WMS ကုန်ချောဂိုဒေါင်နှင့် တင်ပို့မှုစနစ်',
      'zh-TW': 'WMS 成品鞋倉儲與出貨系統'
    },
    description: {
      en: 'Packing verification, carton scanning, warehouse pallet management, and Adidas shipping container loading.',
      my: 'ထုပ်ပိုးမှုစစ်ဆေးခြင်း၊ ဖာခေါင်းဘားကုဒ်ဖတ်ခြင်းနှင့် ကွန်တိန်နာ တင်ပို့မှုဆိုင်ရာ ဂိုဒေါင်စီမံခန့်ခွဲမှု။',
      'zh-TW': '成品鞋裝箱檢驗、外箱條碼刷讀、托盤管理及 Adidas 貨櫃裝船出貨核對。'
    },
    url: 'https://wms.pouchen.internal/fg-dispatch',
    category: 'warehouse',
    tags: ['prd', 'all-factories'],
    status: 'active',
    icon: 'warehouse',
    addedAt: '2026-01-20'
  },
  {
    id: 'hr-portal',
    name: {
      en: 'Pouchen HR & Attendance Portal',
      my: 'HR ဝန်ထမ်းရေးရာနှင့် အလုပ်တက်ရောက်မှု စနစ်',
      'zh-TW': '寶成 HR 差勤與同仁服務入口'
    },
    description: {
      en: 'Biometric time clock management, shift scheduling, leave applications, and digital pay slip access.',
      my: 'လက်ဗွေစနစ် အလုပ်တက်ရောက်မှု၊ အဆိုင်းခွဲဝေမှု၊ ခွင့်တိုင်ကြားခြင်းနှင့် လစာစာရွက် ကြည့်ရှုနိုင်သော စနစ်။',
      'zh-TW': '指紋出勤打卡紀錄、產線排班調班、請假審批流程及電子薪資單查詢。'
    },
    url: 'https://hr.pouchen.internal/portal',
    category: 'hr',
    tags: ['prd', 'all-factories', 'mobile'],
    status: 'active',
    icon: 'hr',
    addedAt: '2026-01-25'
  },
  {
    id: 'bi-dashboard',
    name: {
      en: 'Adidas KPI & Operations BI',
      my: 'ထုတ်လုပ်မှု စွမ်းဆောင်ရည် BI အစီရင်ခံစာ',
      'zh-TW': 'Adidas 營運 KPI 與產能商業智慧看板'
    },
    description: {
      en: 'Executive PowerBI & Grafana operational dashboards for daily output, line efficiency, and target tracking.',
      my: 'နေ့စဉ် ထုတ်လုပ်မှုပန်းတိုင်များ၊ လိုင်းစွမ်းဆောင်ရည်နှင့် KPI များကို စောင့်ကြည့်နိုင်သော BI အစီရင်ခံစာစနစ်။',
      'zh-TW': '高階管理營運視覺化看板，整合各廠每日產出、產線稼動率與 Adidas 月度交付指標。'
    },
    url: 'https://bi.pouchen.internal/reports',
    category: 'reporting',
    tags: ['prd', 'all-factories'],
    status: 'active',
    icon: 'reporting',
    addedAt: '2026-02-01'
  },
  {
    id: 'bpm-eform',
    name: {
      en: 'Enterprise E-Form & Workflow',
      my: 'အီလက်ထရွန်းနစ် ဖောင်နှင့် ခွင့်ပြုချက်စနစ်',
      'zh-TW': '企業電子表單與簽核流程 (BPM)'
    },
    description: {
      en: 'Internal approval workflows for purchasing requisitions, IT asset requests, factory gate passes, and travel.',
      my: 'ဝယ်ယူခွင့်ပြုချက်များ၊ IT ပစ္စည်းတောင်းခံမှုများ၊ ဂိတ်ထွက်ခွင့်နှင့် ခရီးသွားခွင့်ပြုချက်ဆိုင်ရာ အတည်ပြုစနစ်။',
      'zh-TW': '企業無紙化電子表單系統，涵蓋請購單、IT 權限與設備申請、廠區出入放行證及簽呈。'
    },
    url: 'https://bpm.pouchen.internal/flow',
    category: 'collaboration',
    tags: ['prd', 'all-factories', 'mobile'],
    status: 'active',
    icon: 'collaboration',
    addedAt: '2026-02-05'
  },
  {
    id: 'it-servicedesk',
    name: {
      en: 'MM-IT PCB Helpdesk & Ticketing',
      my: 'MM-IT PCB အကူအညီနှင့် လက်မှတ်တောင်းခံမှု စနစ်',
      'zh-TW': 'MM-IT PCB 資訊服務台與報修系統'
    },
    description: {
      en: 'Internal IT support ticket management for network, printer, ERP permissions, and workstation support.',
      my: 'ကွန်ရက်၊ ပရင်တာ၊ ERP လုပ်ပိုင်ခွင့်နှင့် ကွန်ပျူတာ အကူအညီများအတွက် IT ပံ့ပိုးကူညီမှု လက်မှတ်စနစ်။',
      'zh-TW': '工廠資訊服務報修單系統，提供網路異常、條碼印表機、SAP 帳號權限及電腦硬體叫修。'
    },
    url: 'https://itdesk.pouchen.internal/tickets',
    category: 'infrastructure',
    tags: ['prd', 'all-factories'],
    status: 'active',
    icon: 'infrastructure',
    addedAt: '2026-02-10'
  },
  {
    id: 'ffc-compliance',
    name: {
      en: 'Adidas FFC Compliance Tracker',
      my: 'Adidas FFC စည်းမျဉ်းလိုက်နာမှု ခြေရာခံစနစ်',
      'zh-TW': 'Adidas FFC 勞動人權與合規管理'
    },
    description: {
      en: 'Factory Footwear Compliance monitoring for labor standards, health, safety, and brand audit evidence.',
      my: 'အလုပ်သမားစံနှုန်းများ၊ ကျန်းမာရေး၊ ဘေးကင်းလုံခြုံရေးနှင့် စာရင်းစစ်ဆေးမှုဆိုင်ရာ လိုက်နာမှု စောင့်ကြည့်စနစ်။',
      'zh-TW': '鞋類代工廠人權與環境合規追蹤系統，管理 Adidas 勞動人權規範、工安環保及稽核稽查紀錄。'
    },
    url: 'https://ffc.pouchen.internal/compliance',
    category: 'quality',
    tags: ['prd', 'all-factories', 'restricted'],
    status: 'active',
    icon: 'compliance',
    addedAt: '2026-02-12'
  },
  {
    id: 'tpm-maintenance',
    name: {
      en: 'TPM Machine Maintenance System',
      my: 'TPM စက်ယန္တရား ထိန်းသိမ်းမှုစနစ်',
      'zh-TW': 'TPM 設備全面預防保養系統'
    },
    description: {
      en: 'Preventive maintenance scheduling, stitching machine breakdown repairs, spare parts inventory, and calibration.',
      my: 'စက်ပစ္စည်းကြိုတင်ထိန်းသိမ်းမှု၊ ချုပ်စက်ပျက်စီးမှုပြင်ဆင်ခြင်းနှင့် အပိုပစ္စည်းစာရင်း စီမံခန့်ခွဲမှု။',
      'zh-TW': '產線機台預防保養排程、針車故障報修履歷、備品零件庫存及量測儀器校正追蹤。'
    },
    url: 'https://tpm.pouchen.internal/maintenance',
    category: 'mes',
    tags: ['prd', 'b150', 'b160'],
    status: 'active',
    icon: 'gear',
    addedAt: '2026-02-15'
  },
  {
    id: 'zabbix-monitor',
    name: {
      en: 'Network & Server Monitor (Zabbix)',
      my: 'ကွန်ရက်နှင့် ဆာဗာ စောင့်ကြည့်စနစ် (Zabbix)',
      'zh-TW': '網路與伺服器監控平台 (Zabbix)'
    },
    description: {
      en: 'Real-time telemetry for factory core switches, wireless APs, virtual machines, and fiber uplink status.',
      my: 'စက်ရုံတွင်း ဆွစ်ချ်များ၊ ဝိုင်ဖိုင်စနစ်များ၊ ဆာဗာများနှင့် ဖိုင်ဘာလိုင်း အခြေအနေများကို အချိန်နှင့်တပြေးညီ စောင့်ကြည့်သည့် စနစ်။',
      'zh-TW': '廠區核心交換機、無線 AP、虛擬機負載及光纖專線連線狀態即時監控告警。'
    },
    url: 'https://monitor.pouchen.internal/zabbix',
    category: 'infrastructure',
    tags: ['prd', 'restricted'],
    status: 'active',
    icon: 'infrastructure',
    addedAt: '2026-02-18'
  },
  {
    id: 'mes-qas',
    name: {
      en: 'MES Shoeworks (QAS Sandbox)',
      my: 'MES Shoeworks (QAS စမ်းသပ်လေ့ကျင့်မှု)',
      'zh-TW': 'MES Shoeworks 測試與教育訓練環境'
    },
    description: {
      en: 'Sandbox environment for testing new scanning workflows and training factory supervisor personnel.',
      my: 'ဘားကုဒ်စကင်ဖတ်ခြင်း စနစ်အသစ်များကို စမ်းသပ်ခြင်းနှင့် စက်ရုံကြီးကြပ်သူများကို လေ့ကျင့်ပေးသည့် စနစ်။',
      'zh-TW': '新刷讀流程上線前驗證，以及產線組長、幹部與新進人員之教育訓練環境。'
    },
    url: 'https://mesqas.pouchen.internal/shoeworks',
    category: 'mes',
    tags: ['qas', 'dev', 'b150', 'b160'],
    status: 'beta',
    icon: 'mes',
    addedAt: '2026-02-20'
  }
];
