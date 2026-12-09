"""Generate the public one-page CVs (English and Chinese) from the same source as the website.

Needs reportlab (pinned in requirements.txt):  python -m pip install -r requirements.txt
The creation date and file ID are fixed (invariant=1), so repeated runs on one machine give identical
bytes and git shows a change only when the profile content changes. Another platform may compress the
same pages a few bytes differently (zlib), so do not compare the PDF byte-for-byte across machines.

The Chinese CV embeds a Chinese font so that it opens correctly everywhere. The font comes from the
machine (see ZH_FONTS); where none is installed (CI), the committed public/cv-zh.pdf is kept as it is,
so regenerate it locally whenever the profile changes. scripts/check.mjs fails if its edition is stale.
"""
import json
import re
import sys
from pathlib import Path
from xml.sax.saxutils import escape

try:
    from reportlab.lib import colors
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.platypus import SimpleDocTemplate, Paragraph, HRFlowable, KeepTogether
except ImportError:
    sys.exit('reportlab is not installed. Run: python -m pip install -r requirements.txt')

root = Path(__file__).resolve().parent.parent
profile = json.loads((root / 'content/profile.json').read_text(encoding='utf-8'))
ui = json.loads((root / 'content/ui.json').read_text(encoding='utf-8'))
SITE = 'sirunwang.com'
INK, MUTED, GREEN, LINE = '#252d29', '#626b63', '#284e40', '#d7dcd2'

# (regular, bold) TrueType pairs to embed in the Chinese CV; the first pair found is used.
ZH_FONTS = [
    ('C:/Windows/Fonts/Deng.ttf', 'C:/Windows/Fonts/Dengb.ttf'),
    ('C:/Windows/Fonts/simhei.ttf', 'C:/Windows/Fonts/simhei.ttf'),
]
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
SEASONS = {'Spring': '春季', 'Summer': '夏季', 'Fall': '秋季', 'Winter': '冬季'}


def resolve(value, lang):
    """Content files hold translatable text as {"en": ..., "zh": ...}."""
    if isinstance(value, dict) and value and set(value) <= {'en', 'zh'}:
        return value.get(lang) or value.get('en')
    if isinstance(value, list):
        return [resolve(item, lang) for item in value]
    if isinstance(value, dict):
        return {key: resolve(item, lang) for key, item in value.items()}
    return value


def term(text, lang):
    """Same date wording as localizeDates() in scripts/lib/i18n.mjs."""
    if lang != 'zh' or not text:
        return text
    text = re.sub(r'\b(Spring|Summer|Fall|Winter) (\d{4})\b', lambda m: f'{m[2]} 年{SEASONS[m[1]]}', text)
    text = re.sub(r'\b(' + '|'.join(MONTHS) + r') (\d{4})\b', lambda m: f'{m[2]} 年 {MONTHS.index(m[1]) + 1} 月', text)
    text = re.sub(r'\b(\d{4})(?= – )', r'\1 年', text)
    return text.replace(' – present', '至今').replace(' – ', '至 ')


def build(lang, target):
    p = resolve(profile, lang)
    zh = lang == 'zh'
    if zh:
        pair = next((pair for pair in ZH_FONTS if all(Path(f).exists() for f in pair)), None)
        if pair is None:
            print(f'No Chinese font found on this machine; keeping the existing {target.name}')
            return
        pdfmetrics.registerFont(TTFont('CV', pair[0]))
        pdfmetrics.registerFont(TTFont('CV-Bold', pair[1]))
        regular, bold, display = 'CV', 'CV-Bold', 'CV-Bold'
    else:
        regular, bold, display = 'Helvetica', 'Helvetica-Bold', 'Times-Roman'
    wrap = 'CJK' if zh else None
    lead = 1.42 if zh else 1.36
    styles = {
        'name': ParagraphStyle('name', fontName=display, fontSize=20 if zh else 22, leading=26, textColor=colors.HexColor(INK), spaceAfter=3),
        'contact': ParagraphStyle('contact', fontName=regular, fontSize=9, leading=12, textColor=colors.HexColor(MUTED), spaceAfter=7),
        'body': ParagraphStyle('body', fontName=regular, fontSize=9, leading=9 * lead, textColor=colors.HexColor(INK), spaceAfter=4, wordWrap=wrap),
        'section': ParagraphStyle('section', fontName=bold, fontSize=9.5, leading=12, textColor=colors.HexColor(GREEN), spaceBefore=8, spaceAfter=2),
        'title': ParagraphStyle('title', fontName=regular, fontSize=9, leading=9 * lead, textColor=colors.HexColor(INK), wordWrap=wrap),
    }

    def plain(text):
        if not zh:  # the built-in PDF fonts are Latin-1 only
            for old, new in (('–', '-'), ('—', '-'), ('’', "'"), ('Ū', 'U'), ('·', '|')):
                text = text.replace(old, new)
        return escape(text)

    def entry(title, meta, detail):
        meta = ' | '.join(plain(term(part, lang)) for part in meta if part)
        head = f'<font name="{bold}">{plain(title)}</font>' + (f'  <font color="{MUTED}">{meta}</font>' if meta else '')
        return KeepTogether([Paragraph(head, styles['title']), Paragraph(plain(detail), styles['body'])])

    def section(title):
        return [Paragraph(plain(title).upper(), styles['section']), HRFlowable(width='100%', thickness=.5, color=colors.HexColor(LINE), spaceAfter=4)]

    label = lambda key: ui['about'][key][lang]
    studies = ui['list']['and'][lang].join(p['studies'])
    level = f'{p["role"]}，{studies}。' if zh else f'{p["role"]}, {studies}. '
    updated = (f'更新于 {int(p["updated"][:4])} 年 {int(p["updated"][5:7])} 月' if zh else f'Updated {p["updated"]}')
    story = [Paragraph(plain(p['fullName']), styles['name']),
             Paragraph(plain(' | '.join([p['institution'] if zh else p['institutionShort'], p['email'], SITE])), styles['contact']),
             Paragraph(plain(p['bio']), styles['body'])]
    story += section(label('education'))
    story += [entry(p['institution'], [p['education']['period']], level + p['education']['training'])]
    story += section(label('research'))
    for x in p['research']:
        story += [entry(x['title'], [x['course'], x['period']], x['description'])]
    for group in p['experience']:
        story += section(group['title'])
        for x in group['items']:
            story += [entry(x['organization'], [x.get('role'), x.get('place'), x.get('period')], x['detail'])]

    def footer(canvas, document):
        canvas.setFont(regular, 7.5)
        canvas.setFillColor(colors.HexColor(MUTED))
        canvas.drawString(46, 24, p['fullName'])
        canvas.drawRightString(566, 24, updated)

    # Title and subject stay ASCII so scripts/check.mjs can read the edition date from the file.
    doc = SimpleDocTemplate(str(target), pagesize=(612, 792), leftMargin=46, rightMargin=46, topMargin=38, bottomMargin=40,
                            title=f'{profile["name"]} - CV ({lang})', author=profile['name'],
                            subject=f'Curriculum vitae; edition {profile["updated"]}', invariant=1)
    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    print(f'Created {target}')


build('en', root / 'public/cv.pdf')
build('zh', root / 'public/cv-zh.pdf')
