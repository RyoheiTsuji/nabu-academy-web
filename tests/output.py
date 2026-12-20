"""Audit static files without printing page data or suspect values."""
import json
import re
import stat
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree

ORIGIN = 'https://nabu-academy.com'
LOGIN = 'https://app.nabu-academy.com/'
MAIL = 'mailto:contact@nabu-academy.com'
SOCIAL = '/assets/social/nabu-academy.jpg'
ERROR = '/404.html'
SECRET = re.compile(r'-----BEGIN [^\n]*PRIVATE KEY|(?:gh[pousr]_|github_pat_|sk-(?:proj-)?|AKIA|ASIA)[a-zA-Z0-9_-]{16,}|(?i:password|secret|access_token|api_key)\s*[:=]\s*["\']?\S{6,}|sourceMappingURL|SHA256SUMS|START-HERE|W0[234][-_]|/home/|/Users/|(?:control|reference|hold)/')


def require(condition, check):
    if not condition:
        raise ValueError(check)


def files(root):
    require(stat.S_ISDIR(root.lstat().st_mode), 'directory')
    for obj in root.iterdir():
        require(not obj.name.startswith('.'), 'hidden path')
        mode = obj.lstat().st_mode
        if stat.S_ISDIR(mode):
            yield from files(obj)
        else:
            require(stat.S_ISREG(mode), 'non-regular file')
            yield obj


def norm(text):
    return re.sub(r'\s+', '', text)


class Document(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.ids = set()
        self.links, self.images, self.assets = [], [], []
        self.meta, self.values = {}, {}
        self.capture = None
        self.main = False
        self.body_links = []
        self.question_count = 0
        self.text = ''
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        require(tag not in ('base','iframe','form','object','embed','video','audio'), 'unexpected element')
        require(not any(k.startswith('on') for k in a), 'inline event')
        if 'id' in a:
            require(a['id'] not in self.ids, 'duplicate ID')
            self.ids.add(a['id'])
        if tag in ('title','h1','script'):
            require(tag not in self.values, 'duplicate metadata')
            self.capture = tag
            self.values[tag] = ''
        if tag == 'script':
            require(a.get('type') == 'application/ld+json' and 'src' not in a, 'active script')
        if tag == 'main':
            self.main = True
        if tag == 'meta':
            require('http-equiv' not in a, 'unexpected HTTP directive')
            key = a.get('name') or a.get('property')
            if key:
                require(key not in self.meta, 'duplicate meta')
                self.meta[key] = a['content']
        if tag == 'link':
            if a['rel'] == 'canonical':
                require('canonical' not in self.meta, 'duplicate canonical')
                self.meta['canonical'] = a['href']
            else:
                require(a['rel'] in ('icon','apple-touch-icon','stylesheet'), 'link type')
                self.assets.append(a['href'])
        if tag == 'a':
            self.links.append(a['href'])
            if self.main:
                self.body_links.append(a['href'])
        if self.main and tag == 'summary':
            self.question_count += 1
        if tag == 'img':
            require(all(k in a for k in ('width','height','alt')), 'image attributes')
            self.images.append(a['src'])
        if 'src' in a:
            self.assets.append(a['src'])
        if 'srcset' in a:
            self.assets.extend(part.split()[0] for part in a['srcset'].split(','))

    def handle_endtag(self, tag):
        if tag == self.capture:
            self.capture = None
        if tag == 'main':
            self.main = False

    def handle_data(self, data):
        if self.capture:
            self.values[self.capture] += data
        if self.main:
            self.text += data


def check_meta(doc, path, page):
    url = ORIGIN + path
    require(doc.values['title'] == page['title'] and norm(doc.values['h1']) == norm(page['h1']), 'page identity')
    expected = {'canonical':url,'og:url':url,'description':page['description'],
                'og:image:width':'1200','og:image:height':'630','og:image:type':'image/jpeg',
                'twitter:card':'summary_large_image'}
    for channel in ('og:', 'twitter:'):
        expected.update({channel+'title':page['title'], channel+'description':page['description'],
                         channel+'image':ORIGIN+SOCIAL})
        require(doc.meta.get(channel+'image:alt'), 'social alt')
    require(expected.items() <= doc.meta.items(), 'SEO')
    require(doc.meta.get('robots') == ('noindex' if path == ERROR else None), 'robots meta')
    if path != ERROR:
        require(json.loads(doc.values['script'])['url'] == url, 'structured data')
    require(set(page['anchors']) <= doc.ids, 'section anchors')
    require(LOGIN in doc.links and '#top' in doc.links and '/' in doc.links, 'shared navigation')
    require((MAIL in doc.links) == (path in ('/terms/','/privacy/','/contact/')), 'mail scope')
    require(doc.images.count('/assets/screens/grammar-public.webp') == int(path in ('/','/features/')), 'grammar example')
    require(doc.images.count('/assets/screens/note-answers.webp') == int(path == '/features/'), 'comparison image')


def audit(root, pages, fixture=False):
    public = Path('public')
    permitted = {'robots.txt','favicon.ico','apple-touch-icon.png',SOCIAL[1:]}
    for folder, names, ext in [
        ('art','desk study study-detail tutor tutor-detail tutor-mobile-detail thinking thinking-detail','webp'),
        ('icons','grammar reading writing listening','svg'),
        ('screens','grammar-public note-answers','webp'),
        ('brand','nabu-logo-horizontal','webp')]:
        permitted.update(f'assets/{folder}/{name}.{ext}' for name in names.split())
    require({f.relative_to(public).as_posix() for f in files(public)} == permitted, 'public files')
    paths = {p['path']:p for p in pages.values()}
    if fixture:
        paths['/news/example/'] = dict(title='Sample｜NabuAcademy',description='Test description',h1='Sample',anchors={})
    html = {(path.lstrip('/') + ('index.html' if path.endswith('/') else '')): path for path in paths}
    found, docs, styles, used = set(), {}, set(), set()
    media = Path('.astro/media')
    variants = {'resized/'+name+'.webp' for name in ('logo','study','tutor','thinking')}
    fonts, sources = set(), set()
    total = 0
    for f in files(root):
        key = f.relative_to(root).as_posix()
        data = f.read_bytes()
        total += len(data)
        found.add(key)
        require(data, 'empty file')
        if key in permitted:
            require(data == (public/key).read_bytes(), 'asset mismatch')
            if key.endswith('.svg'):
                require(not re.search(rb'(?i)script|href|onload|foreignObject|url\(',data), 'SVG content')
            if not key.endswith(('.txt','.svg')):
                continue
        elif key in variants:
            require(data[:4] == b'RIFF' and data[8:12] == b'WEBP' and data == (media/f.name).read_bytes(), 'image variant')
            continue
        elif key == 'licenses.txt':
            require(data == (media/key).read_bytes() and b'Tailwind Labs' in data and data.count(b'SIL OPEN FONT LICENSE') >= 2, 'notices')
        elif re.fullmatch(r'_astro/(zen-old-mincho|noto-sans-jp)\.[\w-]{8,}\.woff2',key):
            name = f.name.split('.')[0]
            require(data.startswith(b'wOF2') and data == (media/(name+'.woff2')).read_bytes(), 'font mismatch')
            fonts.add('/'+key)
            continue
        elif key in html:
            path = html[key]
            docs[path] = Document(data.decode())
            check_meta(docs[path],path,paths[path])
        elif re.fullmatch(r'_astro/[\w.-]+\.[\w-]{8,}\.css',key):
            styles.add('/'+key)
            local_fonts = r'url\((/_astro/(?:zen-old-mincho|noto-sans-jp)\.[\w-]{8,}\.woff2)\)'
            sources.update(re.findall(local_fonts, data.decode()))
            require(not re.search(r'(?i)@import|url\s*\(', re.sub(local_fonts,'',data.decode())), 'CSS request')
        else:
            require(key == 'sitemap.xml', 'unexpected output')
        text = data.decode()
        require(not SECRET.search(text) and 'DraftOnlySample' not in text, 'sensitive content')
        require(not re.search(r'(?i)[\w.+-]+@[\w.-]+\.[a-z]{2,}',text.replace(MAIL[7:],'')), 'unapproved mail')
        if not fixture:
            require('/news/example/' not in text and 'ExampleBody' not in text, 'fixture leak')
    require(permitted <= found and set(docs)==set(paths) and styles, 'incomplete output')
    for path,doc in docs.items():
        for asset in doc.assets:
            require(asset.startswith('/') and asset[1:] in found, 'missing asset')
            used.add(asset)
        for link in doc.links:
            if link in (LOGIN,MAIL):
                continue
            target = urlsplit(urljoin(ORIGIN+path,link))
            require(target.scheme=='https' and target.netloc=='nabu-academy.com' and not target.query and target.path in docs, 'unknown link')
            require(not target.fragment or target.fragment in docs[target.path].ids, 'broken anchor')
    require('licenses.txt' in found and fonts == sources and len(fonts)==2, 'font references')
    require(all('/'+key in used for key in variants), 'variant references')
    require(styles <= used, 'unreferenced stylesheet')
    require(all('/'+key in used for key in permitted - {'robots.txt', SOCIAL[1:]}),'unused media')
    require(docs['/families/'].question_count == 7, 'questions')
    for page_id, meta in pages.items():
        doc = docs[meta['path']]
        original = (Path('src/copy')/(page_id+'.md')).read_text(encoding='utf-8')
        links = re.findall(r'\[[^\]]+\]\(([^)]+)\)',original)
        actual = [href for href in doc.body_links if not (fixture and href == '/news/example/')]
        require(sorted(links) == sorted(actual),'body navigation')
        text = norm(doc.text)
        for line in original.splitlines():
            if fixture and line == '現在、お知らせはありません。':
                continue
            plain = re.sub(r'^(?:## |- |\d+\. )','',line).replace('**','').replace('|','')
            plain = re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',plain)
            if not plain or plain.startswith('---'):
                continue
            fragments = plain.split(' ／ ') if line.startswith('[') else [plain]
            require(all(norm(item) in text for item in fragments), 'missing rendered text')
    require('/privacy/#external-services' in docs['/terms/'].body_links and '/contact/' in docs['/families/'].body_links,'cross-links')
    require(all(s in docs['/families/'].text for s in ('一般募集は行っていません','18歳未満','18歳以上','教科書の写真も送らないでください','無料です')), 'participation terms')
    for path in ('/','/news/'):
        require(('現在、お知らせはありません。' in docs[path].text) != fixture,'news state')
        if fixture:
            require('/news/example/' in docs[path].links and 'ExampleBody' in docs['/news/example/'].text,'fixture detail')
    robots = (root/'robots.txt').read_text().splitlines()
    require(robots==['User-agent: *','Allow: /','Sitemap: '+ORIGIN+'/sitemap.xml'],'robots')
    locations = ElementTree.parse(root/'sitemap.xml').findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')
    require(sorted(n.text for n in locations)==sorted(ORIGIN+p for p in paths if p!=ERROR),'sitemap')
    print(len(found),'regular files,',total,'bytes,',len(docs),'pages, CSS',sorted(styles))


if __name__ == '__main__':
    try:
        audit(Path('dist'),json.load(sys.stdin), '--fixture' in sys.argv)
    except Exception as error:
        print('Output inspection failed:',str(error) if type(error) is ValueError else type(error).__name__)
        sys.exit(1)
