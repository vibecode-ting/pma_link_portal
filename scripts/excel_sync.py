#!/usr/bin/env python3
"""
Pouchen Myanmar Adidas — Internal System Gallery
Python CLI Excel Synchronization Utility
Two-way synchronization between multi-area JSON files and Excel (.xlsx) workbooks.

Usage:
    python scripts/excel_sync.py export [MM|TW|VN|ALL]
    python scripts/excel_sync.py import [MM|TW|VN|ALL] [optional_xlsx_path]
"""

import sys
import os
import json
import datetime
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

AREAS = {
    'MM': {'prefix': 'mm', 'name': 'Myanmar', 'org': 'Pouchen Myanmar Adidas · MM-IT PCB Team'},
    'TW': {'prefix': 'tw', 'name': 'Taiwan', 'org': 'Pouchen Taiwan · TW-IT Team'},
    'VN': {'prefix': 'vn', 'name': 'Vietnam', 'org': 'Pouchen Vietnam · VN-IT Team'}
}

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, 'data')

HEADER_FONT = Font(name='Segoe UI', size=11, bold=True, color='0F172A')
HEADER_FILL = PatternFill(start_color='F1F5F9', end_color='F1F5F9', fill_type='solid')
REGULAR_FONT = Font(name='Segoe UI', size=10)
THIN_BORDER = Border(
    left=Side(style='thin', color='E2E8F0'),
    right=Side(style='thin', color='E2E8F0'),
    top=Side(style='thin', color='E2E8F0'),
    bottom=Side(style='thin', color='E2E8F0')
)

def load_json(filepath, default=None):
    if not os.path.exists(filepath):
        return default or {}
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"Error loading {filepath}: {e}")
        return default or {}

def save_json(filepath, data):
    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f"  ✓ Saved JSON: {os.path.relpath(filepath, BASE_DIR)}")

def style_sheet(ws, headers):
    for col_idx, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col_idx, value=header)
        cell.font = HEADER_FONT
        cell.fill = HEADER_FILL
        cell.alignment = Alignment(horizontal='left', vertical='center')
        cell.border = THIN_BORDER
    ws.row_dimensions[1].height = 28
    ws.freeze_panes = 'A2'

def auto_fit_columns(ws, max_width=45):
    for col in ws.columns:
        col_letter = get_column_letter(col[0].column)
        max_len = 0
        for cell in col:
            val_str = str(cell.value or '')
            if '\n' in val_str:
                val_str = max(val_str.split('\n'), key=len)
            max_len = max(max_len, len(val_str))
        ws.column_dimensions[col_letter].width = min(max(max_len + 4, 14), max_width)

def export_area(area_code, output_path=None):
    area_code = area_code.upper()
    info = AREAS.get(area_code)
    if not info:
        print(f"Unknown area: {area_code}. Supported: MM, TW, VN, ALL")
        return

    prefix = info['prefix']
    sys_path = os.path.join(DATA_DIR, f"{prefix}systems.json")
    cat_path = os.path.join(DATA_DIR, f"{prefix}categories.json")
    tag_path = os.path.join(DATA_DIR, f"{prefix}tags.json")
    mem_path = os.path.join(DATA_DIR, f"{prefix}members.json")

    systems_data = load_json(sys_path, {'systems': []}).get('systems', [])
    categories_data = load_json(cat_path, {'categories': []}).get('categories', [])
    tags_data = load_json(tag_path, {'tags': []}).get('tags', [])
    members_data = load_json(mem_path, {'members': []}).get('members', [])

    wb = openpyxl.Workbook()

    # 1. Systems Sheet
    ws_sys = wb.active
    ws_sys.title = "Systems"
    sys_headers = [
        'System ID', 'System Name (EN)', 'System Name (MY)', 'System Name (ZH-TW)', 'System Name (VI)',
        'Category', 'URL', 'Icon', 'Status', 'Tags', 'Handled By', 'Backup By',
        'Hide From ALL', 'Cross Region Support', 'Description (EN)', 'Description (MY)', 'Description (ZH-TW)', 'Description (VI)', 'Added Date'
    ]
    style_sheet(ws_sys, sys_headers)
    for row_idx, sys_obj in enumerate(systems_data, 2):
        name = sys_obj.get('name') or {}
        desc = sys_obj.get('description') or {}
        n_en = name if isinstance(name, str) else name.get('en', sys_obj.get('id', ''))
        n_my = '' if isinstance(name, str) else name.get('my', '')
        n_zh = '' if isinstance(name, str) else name.get('zh-TW', '')
        n_vi = '' if isinstance(name, str) else name.get('vi', '')
        d_en = desc if isinstance(desc, str) else desc.get('en', '')
        d_my = '' if isinstance(desc, str) else desc.get('my', '')
        d_zh = '' if isinstance(desc, str) else desc.get('zh-TW', '')
        d_vi = '' if isinstance(desc, str) else desc.get('vi', '')
        tags_str = ', '.join(sys_obj.get('tags') or [])
        backup_str = ', '.join(sys_obj.get('backupBy') or [])

        row_vals = [
            sys_obj.get('id', ''), n_en, n_my, n_zh, n_vi,
            sys_obj.get('category', 'production'),
            sys_obj.get('url', ''),
            sys_obj.get('icon', ''),
            sys_obj.get('status', 'active'),
            tags_str,
            sys_obj.get('handledBy', ''),
            backup_str,
            'YES' if sys_obj.get('hideFromAll') else 'NO',
            'YES' if sys_obj.get('crossRegion') else 'NO',
            d_en, d_my, d_zh, d_vi,
            sys_obj.get('addedAt', '')
        ]
        for c_idx, val in enumerate(row_vals, 1):
            cell = ws_sys.cell(row=row_idx, column=c_idx, value=val)
            cell.font = REGULAR_FONT
            cell.border = THIN_BORDER
    auto_fit_columns(ws_sys)

    # 2. Categories Sheet
    ws_cat = wb.create_sheet(title="Categories")
    cat_headers = ['Category ID', 'Translation Key', 'Label (EN)', 'Label (MY)', 'Label (ZH-TW)', 'Label (VI)']
    style_sheet(ws_cat, cat_headers)
    for row_idx, cat in enumerate(categories_data, 2):
        lbl = cat.get('label') or {}
        row_vals = [
            cat.get('id', ''),
            cat.get('key', f"category.{cat.get('id', '')}"),
            lbl.get('en', cat.get('id', '')),
            lbl.get('my', ''),
            lbl.get('zh-TW', ''),
            lbl.get('vi', '')
        ]
        for c_idx, val in enumerate(row_vals, 1):
            cell = ws_cat.cell(row=row_idx, column=c_idx, value=val)
            cell.font = REGULAR_FONT
            cell.border = THIN_BORDER
    auto_fit_columns(ws_cat)

    # 3. Tags Sheet
    ws_tag = wb.create_sheet(title="Tags")
    tag_headers = ['Tag ID', 'Translation Key', 'Label (EN)', 'Label (MY)', 'Label (ZH-TW)', 'Label (VI)']
    style_sheet(ws_tag, tag_headers)
    for row_idx, tag in enumerate(tags_data, 2):
        lbl = tag.get('label') or {}
        row_vals = [
            tag.get('id', ''),
            tag.get('key', f"tag.{tag.get('id', '')}"),
            lbl.get('en', tag.get('id', '')),
            lbl.get('my', ''),
            lbl.get('zh-TW', ''),
            lbl.get('vi', '')
        ]
        for c_idx, val in enumerate(row_vals, 1):
            cell = ws_tag.cell(row=row_idx, column=c_idx, value=val)
            cell.font = REGULAR_FONT
            cell.border = THIN_BORDER
    auto_fit_columns(ws_tag)

    # 4. Members Sheet
    ws_mem = wb.create_sheet(title="Members")
    mem_headers = [
        'Member ID', 'Full Name', 'Nickname', 'Role (EN)', 'Role (MY)', 'Role (ZH-TW)', 'Role (VI)',
        'Plant / Team', 'Extension', 'Mobile', 'Email', 'Teams', 'Avatar', 'Color',
        'Languages', 'Main Systems', 'Backup Systems'
    ]
    style_sheet(ws_mem, mem_headers)
    for row_idx, m in enumerate(members_data, 2):
        r = m.get('role') or {}
        r_en = r if isinstance(r, str) else r.get('en', '')
        r_my = '' if isinstance(r, str) else r.get('my', '')
        r_zh = '' if isinstance(r, str) else r.get('zh-TW', '')
        r_vi = '' if isinstance(r, str) else r.get('vi', '')
        row_vals = [
            m.get('id', ''),
            m.get('name', ''),
            m.get('nickname', ''),
            r_en, r_my, r_zh, r_vi,
            m.get('plant', ''),
            m.get('extension', ''),
            m.get('mobile', ''),
            m.get('email', ''),
            m.get('teams', ''),
            m.get('avatar', ''),
            m.get('color', ''),
            ', '.join(m.get('languages') or []),
            ', '.join(m.get('mainSystems') or []),
            ', '.join(m.get('backupSystems') or [])
        ]
        for c_idx, val in enumerate(row_vals, 1):
            cell = ws_mem.cell(row=row_idx, column=c_idx, value=val)
            cell.font = REGULAR_FONT
            cell.border = THIN_BORDER
    auto_fit_columns(ws_mem)

    if not output_path:
        output_path = os.path.join(DATA_DIR, f"{prefix}_catalog_template.xlsx")

    wb.save(output_path)
    print(f"✓ Exported {area_code} ({info['name']}) catalog ({len(systems_data)} systems, {len(categories_data)} categories, {len(tags_data)} tags, {len(members_data)} members)")
    print(f"  → File: {os.path.relpath(output_path, BASE_DIR)}")

def import_area(area_code, input_path=None):
    area_code = area_code.upper()
    info = AREAS.get(area_code)
    if not info:
        print(f"Unknown area: {area_code}. Supported: MM, TW, VN, ALL")
        return

    prefix = info['prefix']
    if not input_path:
        input_path = os.path.join(DATA_DIR, f"{prefix}_catalog_template.xlsx")

    if not os.path.exists(input_path):
        print(f"File not found: {input_path}")
        return

    wb = openpyxl.load_workbook(input_path, data_only=True)
    sheet_names_lower = {name.lower(): name for name in wb.sheetnames}

    def get_sheet_rows(name_candidate):
        sheet_name = None
        for k in sheet_names_lower:
            if name_candidate.lower() in k:
                sheet_name = sheet_names_lower[k]
                break
        if not sheet_name:
            return []
        ws = wb[sheet_name]
        rows = list(ws.iter_rows(values_only=True))
        if not rows:
            return []
        headers = [str(h or '').strip().lower() for h in rows[0]]
        records = []
        for r in rows[1:]:
            if not any(r):
                continue
            rec = {}
            for idx, h in enumerate(headers):
                if h:
                    val = r[idx] if idx < len(r) else ''
                    rec[h] = str(val).strip() if val is not None else ''
            records.append(rec)
        return records

    # 1. Systems
    sys_records = get_sheet_rows('systems')
    systems = []
    for r in sys_records:
        sys_id = r.get('system id') or r.get('id')
        if not sys_id:
            continue
        n_en = r.get('system name (en)') or r.get('name (en)') or r.get('name') or sys_id
        n_my = r.get('system name (my)') or r.get('name (my)') or n_en
        n_zh = r.get('system name (zh-tw)') or r.get('name (zh-tw)') or r.get('name (zh)') or n_en
        n_vi = r.get('system name (vi)') or r.get('name (vi)') or n_en
        d_en = r.get('description (en)') or r.get('desc (en)') or r.get('description') or ''
        d_my = r.get('description (my)') or r.get('desc (my)') or ''
        d_zh = r.get('description (zh-tw)') or r.get('desc (zh-tw)') or r.get('desc (zh)') or ''
        d_vi = r.get('description (vi)') or r.get('desc (vi)') or ''
        tags_raw = r.get('tags') or ''
        backups_raw = r.get('backup by') or r.get('backupby') or r.get('backups') or ''
        hide_val = (r.get('hide from all') or r.get('hide') or '').lower()
        cross_val = (r.get('cross region support') or r.get('cross region') or r.get('crossregion') or '').lower()

        systems.append({
            'id': sys_id,
            'name': {'en': n_en, 'my': n_my, 'zh-TW': n_zh, 'vi': n_vi},
            'description': {'en': d_en, 'my': d_my, 'zh-TW': d_zh, 'vi': d_vi},
            'url': r.get('url') or r.get('link') or 'https://',
            'category': r.get('category') or 'production',
            'tags': [t.strip().lower() for t in tags_raw.split(',') if t.strip()],
            'status': r.get('status') or 'active',
            'icon': r.get('icon') or 'assets/icons/mes.png',
            'handledBy': r.get('handled by') or r.get('handledby') or r.get('handler') or '',
            'backupBy': [b.strip() for b in backups_raw.split(',') if b.strip()],
            'hideFromAll': hide_val in ['yes', 'true', '1'],
            'crossRegion': cross_val in ['yes', 'true', '1'],
            'addedAt': r.get('added date') or r.get('addedat') or datetime.date.today().isoformat()
        })

    # 2. Categories
    cat_records = get_sheet_rows('categories')
    categories = []
    for r in cat_records:
        cat_id = (r.get('category id') or r.get('id') or '').lower()
        if not cat_id:
            continue
        lbl_en = r.get('label (en)') or r.get('name (en)') or r.get('label') or cat_id
        lbl_my = r.get('label (my)') or r.get('name (my)') or lbl_en
        lbl_zh = r.get('label (zh-tw)') or r.get('name (zh-tw)') or r.get('label (zh)') or lbl_en
        lbl_vi = r.get('label (vi)') or r.get('name (vi)') or lbl_en
        categories.append({
            'id': cat_id,
            'key': r.get('translation key') or r.get('key') or f"category.{cat_id}",
            'label': {'en': lbl_en, 'my': lbl_my, 'zh-TW': lbl_zh, 'vi': lbl_vi}
        })
    if not any(c['id'] == 'all' for c in categories):
        categories.insert(0, {'id': 'all', 'key': 'category.all', 'label': {'en': 'All', 'my': 'အားလုံး', 'zh-TW': '全部', 'vi': 'Tất cả'}})

    # 3. Tags
    tag_records = get_sheet_rows('tags')
    tags = []
    for r in tag_records:
        tag_id = (r.get('tag id') or r.get('id') or '').lower()
        if not tag_id:
            continue
        lbl_en = r.get('label (en)') or r.get('name (en)') or r.get('label') or tag_id.upper()
        lbl_my = r.get('label (my)') or r.get('name (my)') or lbl_en
        lbl_zh = r.get('label (zh-tw)') or r.get('name (zh-tw)') or r.get('label (zh)') or lbl_en
        lbl_vi = r.get('label (vi)') or r.get('name (vi)') or lbl_en
        tags.append({
            'id': tag_id,
            'key': r.get('translation key') or r.get('key') or f"tag.{tag_id}",
            'label': {'en': lbl_en, 'my': lbl_my, 'zh-TW': lbl_zh, 'vi': lbl_vi}
        })

    # 4. Members
    mem_records = get_sheet_rows('members')
    members = []
    for r in mem_records:
        mem_id = r.get('member id') or r.get('id')
        if not mem_id:
            continue
        r_en = r.get('role (en)') or r.get('role') or 'IT Support'
        r_my = r.get('role (my)') or r_en
        r_zh = r.get('role (zh-tw)') or r.get('role (zh)') or r_en
        r_vi = r.get('role (vi)') or r_en
        langs = [l.strip().upper() for l in (r.get('languages') or 'EN').split(',') if l.strip()]
        mains = [m.strip() for m in (r.get('main systems') or '').split(',') if m.strip()]
        backs = [b.strip() for b in (r.get('backup systems') or '').split(',') if b.strip()]

        members.append({
            'id': mem_id,
            'name': r.get('full name') or r.get('name') or mem_id,
            'nickname': r.get('nickname') or '',
            'role': {'en': r_en, 'my': r_my, 'zh-TW': r_zh, 'vi': r_vi},
            'plant': r.get('plant / team') or r.get('plant') or 'IT Team',
            'extension': r.get('extension') or '',
            'mobile': r.get('mobile') or '',
            'email': r.get('email') or '',
            'teams': r.get('teams') or '',
            'avatar': r.get('avatar') or 'assets/icons/avatar.svg',
            'color': r.get('color') or '#0b6bcb',
            'languages': langs if langs else ['EN'],
            'mainSystems': mains,
            'backupSystems': backs
        })

    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    meta_path = os.path.join(DATA_DIR, 'meta.json')
    meta_obj = load_json(meta_path, {'version': '1.0.1'})
    meta_obj['updatedAt'] = now_iso

    save_json(os.path.join(DATA_DIR, f"{prefix}systems.json"), {'version': meta_obj.get('version', '1.0.1'), 'updatedAt': now_iso, 'systems': systems})
    save_json(os.path.join(DATA_DIR, f"{prefix}categories.json"), {'categories': categories})
    save_json(os.path.join(DATA_DIR, f"{prefix}tags.json"), {'tags': tags})
    save_json(os.path.join(DATA_DIR, f"{prefix}members.json"), {'version': meta_obj.get('version', '1.0.1'), 'updatedAt': now_iso, 'organization': info['org'], 'members': members})
    save_json(meta_path, meta_obj)

    print(f"✓ Imported {area_code} from {os.path.relpath(input_path, BASE_DIR)}:")
    print(f"  • Systems: {len(systems)}")
    print(f"  • Categories: {len(categories)}")
    print(f"  • Tags: {len(tags)}")
    print(f"  • Members: {len(members)}")

def main():
    if len(sys.argv) < 2:
        print("Usage:")
        print("  python scripts/excel_sync.py export [MM|TW|VN|ALL]")
        print("  python scripts/excel_sync.py import [MM|TW|VN|ALL] [path_to_xlsx]")
        sys.exit(1)

    cmd = sys.argv[1].lower()
    area = sys.argv[2].upper() if len(sys.argv) > 2 else 'MM'
    custom_path = sys.argv[3] if len(sys.argv) > 3 else None

    if cmd == 'export':
        if area == 'ALL':
            for a in AREAS:
                export_area(a)
        else:
            export_area(area, custom_path)
    elif cmd == 'import':
        if area == 'ALL':
            for a in AREAS:
                import_area(a)
        else:
            import_area(area, custom_path)
    else:
        print(f"Unknown command: {cmd}. Use 'export' or 'import'.")

if __name__ == '__main__':
    main()
