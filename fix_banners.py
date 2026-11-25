import re

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Team banner: remove badge, wrap h1+p in team-title-row
old_team_info = (
    '          <div class="team-banner-info">\n'
    '            <div class="team-banner-badge" data-i18n="team.badge">IT Directory</div>\n'
    '            <h1 class="team-banner-title" data-i18n="team.meetBanner">Meet Our Team</h1>\n'
    '            <p class="team-banner-sub" data-i18n="team.meetSub">Direct technical contacts, system ownership, and factory support directory</p>\n'
    '          </div>'
)
new_team_info = (
    '          <div class="team-banner-info">\n'
    '            <div class="team-title-row">\n'
    '              <h1 class="team-banner-title" data-i18n="team.meetBanner">Meet Our Team</h1>\n'
    '              <p class="team-banner-sub" data-i18n="team.meetSub">Direct technical contacts, system ownership, and factory support directory</p>\n'
    '            </div>\n'
    '          </div>'
)
if old_team_info in content:
    content = content.replace(old_team_info, new_team_info)
    print('Team banner info replaced')
else:
    print('ERROR: team banner info not found')

# 2. Remove emoji from plant filter label
old_plant = '<span class="team-plant-filter-label">\U0001f3ed Plant:</span>'
new_plant = '<span class="team-plant-filter-label">Plant:</span>'
if old_plant in content:
    content = content.replace(old_plant, new_plant)
    print('Plant emoji removed')
else:
    print('ERROR: plant label not found')

# 3. Remove mode-icon spans
content, n1 = re.subn(r'<span class="mode-icon">[^<]+</span> ', '', content)
print(f'mode-icon spans removed: {n1}')

# 4. About banner: change badge text, wrap h1+p in about-title-row
old_about = (
    '          <div class="designer-badge" data-i18n="about.badge">Internal Enterprise Directory</div>\n'
    '          <h1 class="designer-hero-title" data-i18n="about.heroTitle">About Pouchen Link Portal</h1>\n'
    '          <p class="designer-hero-sub" data-i18n="about.heroSub">Unified access catalog covering digital manufacturing, ERP, telemetry, and business applications across Myanmar production facilities.</p>'
)
new_about = (
    '          <div class="designer-badge" data-i18n="about.badge">INTERNAL SYSTEMS URL GUIDE</div>\n'
    '          <div class="about-title-row">\n'
    '            <h1 class="designer-hero-title" data-i18n="about.heroTitle">About Pouchen Link Portal</h1>\n'
    '            <p class="designer-hero-sub" data-i18n="about.heroSub">Unified access catalog covering digital manufacturing, ERP, telemetry, and business applications across Myanmar production facilities.</p>\n'
    '          </div>'
)
if old_about in content:
    content = content.replace(old_about, new_about)
    print('About banner replaced')
else:
    print('ERROR: about banner not found')

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')
