// Centegix IA, page level only (no fields or +actions), read from Dim's Figma IA (Designer's path, section 1965:203997).
// '!' prefix = coral (the same thing built again in another product), '*' prefix = new home (after).
// '+' (after the marker) = a page action, drawn smaller with a dashed edge; 'Label|chip' adds a chip.
// A node is a string (leaf) or [label, children]. note: designer's own question on the map, shown as an amber chip.

export const before = ['Before unification', [
  ['CrisisAlert + Safety Blueprint', [
    ['!Dashboard', ['Map']],
    ['Admin Panel', [
      ['!Users', ['!Edit Users', '!Import Users', '!+Add User', '!+Remove User', '!+Send Welcome Email']],
      '!Badge Health', '!Visitor Badge Health',
      ['Alert Types', ['New Alert Type', 'Edit Alert Type', 'Change Permissions']],
      'Responder Types',
      ['!IP Integrations', ['!New Custom IP Integration', '!New Prebuilt Integration', 'Edit Haystax Integration', 'Edit Telecenter U Integration']],
      'External IP Settings', 'Internal IP Settings',
      ['Badge Training', ['Schedule Badge Training', 'Badge Training Report']],
      'Alerts Report', 'Users Report', 'Responders Report', 'Group Settings', '!Location Settings', 'Copy Alert Settings',
    ]],
    ['Safety Blueprint', [
      ['!Dashboard', [['Asset', ['Asset Details']]]],
      ['!My Sites', ['Site']],
      ['!My Accounts', ['Assets']],
    ]],
    'Support Portal?',
    '!Logout',
  ]],
  ['Installer app', [
    ['!Locations', [['Locations', ['Location Details (map)', 'Edit Location']]]],
    ['Admin', [
      '!Add User', '!User Search', 'User Mapping', 'Add Group', 'View Zigbee Gateways', 'View LoRa Gateways', 'View Intercoms',
      '!Bulk Import Devices', '!Hardware Search', '!Add Location', '!Import Locations', ['!Partners', ['Partner Details', '!+Add Partner']],
    ]],
    '!Logout',
  ]],
  ['Visitor Management', [
    '!Dashboard',
    ['Admin Check-ins', ['New Check-in Entry']],
    ['Known Visitor List', ['New Visitor (manually)', 'New Visitor (import)', 'Edit Known Visitor']],
    ['Watchlist', ['New Visitor in Watchlist']],
    ['Visitor Types', ['New Visitor Type']],
    ['Stations', ['New Station', 'Edit Station']],
    ['Documents & Questionnaires', ['New Document', 'Edit Document', 'New Questionnaire', 'Edit Questionnaire']],
    ['!Integrations', ['!New Integration']],
    ['Printer Configuration', ['New Printer', 'Modify Printer']],
    ['!Manage Users', ['!Invite User', '!Import User', '!Edit User']],
    ['!Roles & Permissions', ['!New Role']],
    ['!Account/Sites Configuration', ['!New Account', '!Edit Account']],
    '!My Profile',
    '!Sign Out',
  ]],
  // the other products have no AS IS map in Dim's Figma: names only
  ['Not mapped yet', ['Partner portal', 'Map configuration', 'Reunification']],
]];

// the designer's own question marks on the AS IS map (orange "Unite?" arrows)
export const notes = [
  { between: ['Badge Health', 'Visitor Badge Health'], text: 'Unite / tabs?' },
  { between: ['External IP Settings', 'Internal IP Settings'], text: 'Unite?' },
];

// After: the admin side as shipped, read from the open sidebars in Figma (Designer's path › Nav, 2063:42534) and the final screens,
// plus the product apps from Dim's TO BE map. '^' = an admin level (outlined pill), 'Label|chip' adds a chip.
// Site-level Visitor Management has no screen, so it stays collapsed.
export const after = ['After unification', [
  ['^Global admin|CENTEGIX staff · set once', [
    ['Global configuration', [
      '*Accounts', '*Sites', '*Employees', 'Customer logins',
      ['*Roles & permissions', ['Internal roles']],
      '*Integrations', 'Partners', '*Devices',
      ['Map configuration', [['Responder view', ['Assets', 'Alerts', 'Labels', 'Devices']]]],
    ]],
    ['CrisisAlert', ['Default alert workflows']],
    ['Safety Blueprint', ['Asset types']],
    ['Visitor Management', ['Transaction profile', 'Transaction workflows', 'Flags']],
  ]],
  ['^Account admin|inherited', [
    '*Account picker',
    ['Configuration', [
      'Account details', 'Sites', 'Users', ['Roles & permissions', ['External roles']],
      'IP settings', 'Devices', 'Data import', 'Map configuration',
    ]],
    ['CrisisAlert', ['Alert workflow', 'Activation methods', 'Responder profiles', 'Drills', 'Drill workflow']],
    ['Safety Blueprint', ['Asset types', 'Map label styles', 'Route styles']],
    ['Visitor Management', ['People', 'Transaction profile', 'Transaction workflow', 'Printers', 'Stations', 'Flags', 'Documents & Questionnaires']],
  ]],
  ['^Site admin|inherited', [
    '*Site picker',
    ['Configuration', ['Site details']],
    ['CrisisAlert', ['Alert workflow', 'Activation methods', 'Responder profiles', 'Drills', 'Drill workflow']],
    ['Safety Blueprint', ['Map', 'Assets', 'Labels', 'Routes']],
    'Visitor Management',
  ]],
  ['Apps · products in use', [
    ['Map / Dashboard', ['Map Editor', 'Drill Report', 'Alerts Report', 'Alert Card']],
    ['Visitor Management', ['Customer Dashboard', 'Printer Configuration', 'Visitors', 'Documents & Questionnaires', 'Admin Check-ins']],
    ['My Profile', ['Roles & Permissions', 'Account & Sites Tree', 'User Data']],
    'Device Installer',
    ['Authentication Flows', ['Landing / Routing', 'SSO Integrations']],
  ]],
]];
