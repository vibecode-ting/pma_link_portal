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
import re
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

def _load_meta_areas():
    meta = load_json(os.path.join(DATA_DIR, 'meta.json'), {})
    for a in (meta.get('areas') or []):
        code = str(a.get('id') or '').upper().strip()
        if code and code not in AREAS:
            prefix = str(a.get('filePrefix') or code).lower().strip()
            AREAS[code] = {
                'prefix': prefix,
                'name': a.get('name') or code,
                'org': a.get('org') or f"Pouchen {a.get('name') or code} · {code}-IT Team"
            }

_load_meta_areas()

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

def parse_serial(val, fallback):
    if val is None or str(val).strip() == '':
        return fallback
    try:
        num = float(str(val).strip())
        return int(num) if num.is_integer() else num
    except (ValueError, TypeError):
        return fallback

def sort_by_serial(items, keep_all_first=False):
    indexed = []
    for idx, item in enumerate(items or []):
        copy = dict(item)
        if keep_all_first and copy.get('id') == 'all':
            copy['serial'] = 0
        else:
            copy['serial'] = parse_serial(copy.get('serial'), idx + (0 if keep_all_first else 1))
        indexed.append((idx, copy))

    def sort_key(pair):
        idx, obj = pair
        is_all = 0 if (keep_all_first and obj.get('id') == 'all') else 1
        return (is_all, float(obj.get('serial', 999999)), idx)

    indexed.sort(key=sort_key)
    return [pair[1] for pair in indexed]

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

    systems_data = sort_by_serial(load_json(sys_path, {'systems': []}).get('systems', []), False)
    categories_data = sort_by_serial(load_json(cat_path, {'categories': []}).get('categories', []), True)
    tags_data = sort_by_serial(load_json(tag_path, {'tags': []}).get('tags', []), False)
    members_data = sort_by_serial(load_json(mem_path, {'members': []}).get('members', []), False)

    wb = openpyxl.Workbook()

    # 1. Systems Sheet
    ws_sys = wb.active
    ws_sys.title = "Systems"
    sys_headers = [
        'Serial', 'System ID', 'System Name (EN)', 'System Name (MY)', 'System Name (ZH-TW)', 'System Name (VI)',
        'Category', 'URL', 'Icon', 'Status', 'Tags', 'Handled By', 'Backup By',
        'Hide From ALL', 'Hide From Member Card', 'Cross Region Support', 'Added Date'
    ]
    style_sheet(ws_sys, sys_headers)
    for row_idx, sys_obj in enumerate(systems_data, 2):
        name = sys_obj.get('name') or {}
        n_en = name if isinstance(name, str) else name.get('en', sys_obj.get('id', ''))
        n_my = '' if isinstance(name, str) else name.get('my', '')
        n_zh = '' if isinstance(name, str) else name.get('zh-TW', '')
        n_vi = '' if isinstance(name, str) else name.get('vi', '')
        tags_str = ', '.join(sys_obj.get('tags') or [])
        backup_str = ', '.join(sys_obj.get('backupBy') or [])

        row_vals = [
            sys_obj.get('serial', row_idx - 1),
            sys_obj.get('id', ''), n_en, n_my, n_zh, n_vi,
            sys_obj.get('category', 'production'),
            sys_obj.get('url', ''),
            sys_obj.get('icon', ''),
            sys_obj.get('status', 'active'),
            tags_str,
            sys_obj.get('handledBy', ''),
            backup_str,
            'YES' if sys_obj.get('hideFromAll') else 'NO',
            'YES' if sys_obj.get('hideFromMemberCard') else 'NO',
            'YES' if sys_obj.get('crossRegion') else 'NO',
            sys_obj.get('addedAt', '')
        ]
        for c_idx, val in enumerate(row_vals, 1):
            cell = ws_sys.cell(row=row_idx, column=c_idx, value=val)
            cell.font = REGULAR_FONT
            cell.border = THIN_BORDER
    auto_fit_columns(ws_sys)

    # 2. Categories Sheet
    ws_cat = wb.create_sheet(title="Categories")
    cat_headers = ['Serial', 'Category ID', 'Translation Key', 'Label (EN)', 'Label (MY)', 'Label (ZH-TW)', 'Label (VI)']
    style_sheet(ws_cat, cat_headers)
    for row_idx, cat in enumerate(categories_data, 2):
        lbl = cat.get('label') or {}
        cat_serial = 0 if cat.get('id') == 'all' else cat.get('serial', row_idx - 2)
        row_vals = [
            cat_serial,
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
    tag_headers = ['Serial', 'Tag ID', 'Translation Key', 'Label (EN)', 'Label (MY)', 'Label (ZH-TW)', 'Label (VI)', 'Border Color', 'Border Px']
    style_sheet(ws_tag, tag_headers)
    for row_idx, tag in enumerate(tags_data, 2):
        lbl = tag.get('label') or {}
        b_color = str(tag.get('borderColor') or '').strip()
        try:
            b_px_num = int(tag.get('borderPx') or 0)
        except (TypeError, ValueError):
            b_px_num = 0
        has_border = bool(b_color) and b_px_num > 0
        row_vals = [
            tag.get('serial', row_idx - 1),
            tag.get('id', ''),
            tag.get('key', f"tag.{tag.get('id', '')}"),
            lbl.get('en', tag.get('id', '')),
            lbl.get('my', ''),
            lbl.get('zh-TW', ''),
            lbl.get('vi', ''),
            b_color if has_border else 'none',
            b_px_num if has_border else 'none'
        ]
        for c_idx, val in enumerate(row_vals, 1):
            cell = ws_tag.cell(row=row_idx, column=c_idx, value=val)
            cell.font = REGULAR_FONT
            cell.border = THIN_BORDER
    auto_fit_columns(ws_tag)

    # 4. Members Sheet
    ws_mem = wb.create_sheet(title="Members")
    mem_headers = [
        'Serial', 'Member ID', 'Full Name', 'Nickname',
        'Plant / Team', 'Extension', 'Mobile', 'Email', 'Teams', 'Website', 'Avatar', 'Color',
        'Languages', 'Main Systems', 'Backup Systems'
    ]
    style_sheet(ws_mem, mem_headers)
    for row_idx, m in enumerate(members_data, 2):
        row_vals = [
            m.get('serial', row_idx - 1),
            m.get('id', ''),
            m.get('name', ''),
            m.get('nickname', ''),
            m.get('plant', ''),
            m.get('extension', ''),
            m.get('mobile', ''),
            m.get('email', ''),
            m.get('teams', ''),
            m.get('website', ''),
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

    # 5. Icons Sheet
    icons_path = os.path.join(DATA_DIR, 'icons.json')
    icons_data = sort_by_serial(load_json(icons_path, {'icons': []}).get('icons', []), False)

    def normalize_icon_key(val):
        s = str(val or '').strip().lstrip('./')
        if s.startswith('assets/icons/'):
            return s[len('assets/icons/'):].lower()
        return s.lower()

    usage_map = {}
    for a_info in AREAS.values():
        a_pref = a_info['prefix']
        a_sys_file = f"{a_pref}systems.json"
        a_mem_file = f"{a_pref}members.json"
        for s_item in load_json(os.path.join(DATA_DIR, a_sys_file), {'systems': []}).get('systems', []):
            key = normalize_icon_key(s_item.get('icon', ''))
            if key:
                s_name = (s_item.get('name') or {}).get('en') if isinstance(s_item.get('name'), dict) else s_item.get('id', '')
                usage_map.setdefault(key, []).append((s_name or s_item.get('id', ''), a_sys_file))
        for m_item in load_json(os.path.join(DATA_DIR, a_mem_file), {'members': []}).get('members', []):
            key = normalize_icon_key(m_item.get('avatar', ''))
            if key:
                m_lbl = f"{m_item.get('nickname')} ({m_item.get('id')})" if m_item.get('nickname') else (m_item.get('name') or m_item.get('id', ''))
                usage_map.setdefault(key, []).append((m_lbl, a_mem_file))

    ws_icons = wb.create_sheet(title="Icons")
    icon_headers = ['Serial', 'Icon Name', 'Path', 'Status', 'Used By', 'Used Files']
    style_sheet(ws_icons, icon_headers)
    for row_idx, ic in enumerate(icons_data, 2):
        ic_name = ic if isinstance(ic, str) else ic.get('name', '')
        ic_path = ic if isinstance(ic, str) else ic.get('path', f"assets/icons/{ic_name}")
        key = normalize_icon_key(ic_path or ic_name)
        refs = usage_map.get(key, [])
        used_by_str = ', '.join([f"{lbl} [{fn}]" for lbl, fn in refs])
        used_files_str = ', '.join(dict.fromkeys([fn for _, fn in refs]))
        row_vals = [
            ic.get('serial', row_idx - 1) if isinstance(ic, dict) else row_idx - 1,
            ic_name,
            ic_path,
            'synced',
            used_by_str,
            used_files_str
        ]
        for c_idx, val in enumerate(row_vals, 1):
            cell = ws_icons.cell(row=row_idx, column=c_idx, value=val)
            cell.font = REGULAR_FONT
            cell.border = THIN_BORDER
    auto_fit_columns(ws_icons)

    if not output_path:
        output_path = os.path.join(DATA_DIR, f"{prefix}_catalog_template.xlsx")

    wb.save(output_path)
    print(f"✓ Exported {area_code} ({info['name']}) catalog ({len(systems_data)} systems, {len(categories_data)} categories, {len(tags_data)} tags, {len(members_data)} members, {len(icons_data)} icons)")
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
    for idx, r in enumerate(sys_records, 1):
        sys_id = r.get('system id') or r.get('id')
        if not sys_id:
            continue
        serial = parse_serial(r.get('serial') or r.get('seq') or r.get('sort') or r.get('order') or r.get('no'), idx)
        n_en = r.get('system name (en)') or r.get('name (en)') or r.get('name') or sys_id
        n_my = r.get('system name (my)') or r.get('name (my)') or n_en
        n_zh = r.get('system name (zh-tw)') or r.get('name (zh-tw)') or r.get('name (zh)') or n_en
        n_vi = r.get('system name (vi)') or r.get('name (vi)') or n_en
        tags_raw = r.get('tags') or ''
        backups_raw = r.get('backup by') or r.get('backupby') or r.get('backups') or ''
        hide_val = (r.get('hide from all') or r.get('hide') or '').lower()
        hide_member_val = (r.get('hide from member card') or r.get('hidefrommembercard') or '').lower()
        cross_val = (r.get('cross region support') or r.get('cross region') or r.get('crossregion') or '').lower()

        systems.append({
            'serial': serial,
            'id': sys_id,
            'name': {'en': n_en, 'my': n_my, 'zh-TW': n_zh, 'vi': n_vi},
            'url': r.get('url') or r.get('link') or 'https://',
            'category': r.get('category') or 'production',
            'tags': [t.strip().lower() for t in tags_raw.split(',') if t.strip()],
            'status': r.get('status') or 'active',
            'icon': r.get('icon') or 'assets/icons/system.png',
            'handledBy': r.get('handled by') or r.get('handledby') or r.get('handler') or '',
            'backupBy': [b.strip() for b in backups_raw.split(',') if b.strip()],
            'hideFromAll': hide_val in ['yes', 'true', '1'],
            'hideFromMemberCard': hide_member_val in ['yes', 'true', '1'],
            'crossRegion': cross_val in ['yes', 'true', '1'],
            'addedAt': r.get('added date') or r.get('addedat') or datetime.date.today().isoformat()
        })
    systems = sort_by_serial(systems, False)

    # 2. Categories
    cat_records = get_sheet_rows('categories')
    categories = []
    for idx, r in enumerate(cat_records, 1):
        cat_id = (r.get('category id') or r.get('id') or '').lower()
        if not cat_id:
            continue
        serial = 0 if cat_id == 'all' else parse_serial(r.get('serial') or r.get('seq') or r.get('sort') or r.get('order') or r.get('no'), idx)
        lbl_en = r.get('label (en)') or r.get('name (en)') or r.get('label') or cat_id
        lbl_my = r.get('label (my)') or r.get('name (my)') or lbl_en
        lbl_zh = r.get('label (zh-tw)') or r.get('name (zh-tw)') or r.get('label (zh)') or lbl_en
        lbl_vi = r.get('label (vi)') or r.get('name (vi)') or lbl_en
        categories.append({
            'serial': serial,
            'id': cat_id,
            'key': r.get('translation key') or r.get('key') or f"category.{cat_id}",
            'label': {'en': lbl_en, 'my': lbl_my, 'zh-TW': lbl_zh, 'vi': lbl_vi}
        })
    if not any(c['id'] == 'all' for c in categories):
        categories.insert(0, {'serial': 0, 'id': 'all', 'key': 'category.all', 'label': {'en': 'All', 'my': 'အားလုံး', 'zh-TW': '全部', 'vi': 'Tất cả'}})
    categories = sort_by_serial(categories, True)

    # 3. Tags
    tag_records = get_sheet_rows('tags')
    tags = []
    for idx, r in enumerate(tag_records, 1):
        tag_id = (r.get('tag id') or r.get('id') or '').lower()
        if not tag_id:
            continue
        serial = parse_serial(r.get('serial') or r.get('seq') or r.get('sort') or r.get('order') or r.get('no'), idx)
        lbl_en = r.get('label (en)') or r.get('name (en)') or r.get('label') or tag_id.upper()
        lbl_my = r.get('label (my)') or r.get('name (my)') or lbl_en
        lbl_zh = r.get('label (zh-tw)') or r.get('name (zh-tw)') or r.get('label (zh)') or lbl_en
        lbl_vi = r.get('label (vi)') or r.get('name (vi)') or lbl_en

        has_border_cols = any(k in r for k in ('border color', 'bordercolor', 'card border color', 'border px', 'borderpx', 'border width', 'border width (px)'))
        if not has_border_cols:
            if tag_id == 'prd':
                b_color, b_px = '#10b981', 2
            elif tag_id == 'qas':
                b_color, b_px = '#f59e0b', 2
            else:
                b_color, b_px = '', 0
        else:
            raw_color = str(r.get('border color') or r.get('bordercolor') or r.get('card border color') or '').strip()
            b_color = ''
            if raw_color and raw_color.lower() not in ('none', 'null', 'default', 'unset', '-'):
                c = raw_color if raw_color.startswith('#') else (f"#{raw_color}" if re.match(r'^[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$', raw_color) else raw_color)
                if re.match(r'^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$', c):
                    b_color = ('#' + c[1]*2 + c[2]*2 + c[3]*2 if len(c) == 4 else c).lower()

            raw_px = str(r.get('border px') or r.get('borderpx') or r.get('border width') or r.get('border width (px)') or '').strip().lower()
            if raw_px.endswith('px'):
                raw_px = raw_px[:-2].strip()
            if raw_px in ('none', 'null', 'default', 'unset', '-', '0'):
                b_px = 0
            elif not raw_px:
                b_px = 2 if b_color else 0
            else:
                try:
                    b_px = max(1, min(12, int(float(raw_px))))
                except ValueError:
                    b_px = 0
            if not b_color or b_px <= 0:
                b_color, b_px = '', 0

        tags.append({
            'serial': serial,
            'id': tag_id,
            'key': r.get('translation key') or r.get('key') or f"tag.{tag_id}",
            'label': {'en': lbl_en, 'my': lbl_my, 'zh-TW': lbl_zh, 'vi': lbl_vi},
            'borderColor': b_color,
            'borderPx': b_px
        })
    tags = sort_by_serial(tags, False)

    # 4. Members
    mem_records = get_sheet_rows('members')
    members = []
    for idx, r in enumerate(mem_records, 1):
        mem_id = r.get('member id') or r.get('id')
        if not mem_id:
            continue
        serial = parse_serial(r.get('serial') or r.get('seq') or r.get('sort') or r.get('order') or r.get('no'), idx)
        langs = [l.strip().upper() for l in (r.get('languages') or 'EN').split(',') if l.strip()]
        mains = [m.strip() for m in (r.get('main systems') or '').split(',') if m.strip()]
        backs = [b.strip() for b in (r.get('backup systems') or '').split(',') if b.strip()]

        members.append({
            'serial': serial,
            'id': mem_id,
            'name': r.get('full name') or r.get('name') or mem_id,
            'nickname': r.get('nickname') or '',
            'plant': r.get('plant / team') or r.get('plant') or 'IT Team',
            'extension': r.get('extension') or '',
            'mobile': r.get('mobile') or '',
            'email': r.get('email') or '',
            'teams': r.get('teams') or '',
            'website': r.get('website') or r.get('website url') or r.get('web') or '',
            'avatar': r.get('avatar') or 'assets/icons/avatar.svg',
            'color': r.get('color') or '#0b6bcb',
            'languages': langs if langs else ['EN'],
            'mainSystems': mains,
            'backupSystems': backs
        })
    members = sort_by_serial(members, False)

    # 5. Icons
    icon_records = get_sheet_rows('icons')
    icons_path = os.path.join(DATA_DIR, 'icons.json')
    existing_icons_json = load_json(icons_path, {'icons': []})
    imported_icons = []
    for idx, r in enumerate(icon_records, 1):
        ic_name = (r.get('icon name') or r.get('name') or r.get('filename') or '').strip()
        ic_path = (r.get('path') or r.get('icon path') or '').strip()
        if not ic_name and ic_path:
            ic_name = ic_path.split('/')[-1]
        if not ic_name:
            continue
        imported_icons.append({
            'serial': parse_serial(r.get('serial') or r.get('seq') or r.get('sort') or r.get('order') or r.get('no'), idx),
            'name': ic_name,
            'path': ic_path or f"assets/icons/{ic_name}"
        })
    imported_icons = sort_by_serial(imported_icons, False)

    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    meta_path = os.path.join(DATA_DIR, 'meta.json')
    meta_obj = load_json(meta_path, {'version': '1.0.1'})
    meta_obj['updatedAt'] = now_iso

    save_json(os.path.join(DATA_DIR, f"{prefix}systems.json"), {'version': meta_obj.get('version', '1.0.1'), 'updatedAt': now_iso, 'systems': systems})
    save_json(os.path.join(DATA_DIR, f"{prefix}categories.json"), {'categories': categories})
    save_json(os.path.join(DATA_DIR, f"{prefix}tags.json"), {'tags': tags})
    save_json(os.path.join(DATA_DIR, f"{prefix}members.json"), {'version': meta_obj.get('version', '1.0.1'), 'updatedAt': now_iso, 'organization': info['org'], 'members': members})
    if imported_icons:
        old_pairs = [(ic.get('name'), ic.get('path')) for ic in existing_icons_json.get('icons', []) if isinstance(ic, dict)]
        new_pairs = [(ic['name'], ic['path']) for ic in imported_icons]
        if old_pairs != new_pairs:
            save_json(icons_path, {'updatedAt': now_iso, 'icons': [{'name': ic['name'], 'path': ic['path']} for ic in imported_icons]})
    save_json(meta_path, meta_obj)

    print(f"✓ Imported {area_code} from {os.path.relpath(input_path, BASE_DIR)}:")
    print(f"  • Systems: {len(systems)}")
    print(f"  • Categories: {len(categories)}")
    print(f"  • Tags: {len(tags)}")
    print(f"  • Members: {len(members)}")
    if imported_icons:
        print(f"  • Icons: {len(imported_icons)}")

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
