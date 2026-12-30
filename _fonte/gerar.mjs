import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { origin, pages, byId, languages, htmlLang, labels, redirects, filename, escape, discordUrl, checkDiscordInvites, pageUpdated, storeUrls, daily, bannedCopy } from './site.mjs';

import { renderBoards } from './tabuleiros.mjs';
import { loadBlog, planPages, hreflangs, selector, renderBody, headParts, renderFeed, sitemapEntries, blogBase, indexPath, categoryPath, articlePath, feedPath, homeBlog, jsonScript } from './blog.mjs';

// No page is rendered with a placeholder Discord invite unless MELBEES_DISCORD_PENDENTE_OK says so.
checkDiscordInvites();
const root = fileURLToPath(new URL('../', import.meta.url));
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const write = (p, text) => { const dest = path.join(root, p); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, text.replaceAll('\r\n', '\n'), 'utf8'); };
const adsenseClient = 'ca-pub-6020962423041240';
const partials = Object.fromEntries(['head', 'header', 'menu', 'footer'].map(name => [name, read(`_fonte/partials/${name}.html`)]));
const partial = (name, values) => partials[name].replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!(key in values)) throw new Error(`Missing ${name}.${key}`);
  return values[key];
});
const metadata = JSON.parse(read('_fonte/metadata.json'));
const boardData = JSON.parse(read('_fonte/tabuleiros.json'));
// Como jogar sits in the menu and the footer of every page (Marketing#96): the rules are what a new visitor looks for first.
const menuIds = ['jogo', 'como-jogar', 'professores', 'speedrun', 'imprensa', 'sobre', 'contato', 'privacidade'];
// Drafts never count: a language gets its Blog link only once it has a published article.
const blog = loadBlog(path.join(root, '_fonte/conteudo'));
const blogPages = planPages(blog);
// Blog first (Owner, 22/11/2026): the content is what a visitor and a search engine should meet before anything else.
const menuFor = lang => blog.has(lang) ? ['blog', ...menuIds] : menuIds;
// Top menu (Owner, 22/11/2026): content, the game, the tool and the speedrun hub first; the institutional pages live in the footer.
// "speedrun-hub" is the blog's Speedrun category once it has a published article; before that it is the Melbees speedrun page.
const headerFor = lang => blog.has(lang) ? ['blog', 'jogo', 'como-jogar', 'campo-minado', blog.inCategory(lang, 'speedrun').length ? 'speedrun-hub' : 'speedrun', 'professores'] : menuIds;
const textOnly = s => s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
function links(ids, lang) {
  return ids.map(id => `<a class="keep-src" href="${id === 'blog' ? indexPath(lang) : id === 'speedrun-hub' ? categoryPath(lang, 'speedrun') : byId[id].paths[lang]}">${id === 'speedrun-hub' ? labels[lang].speedrun : labels[lang][id]}</a>`).join('');
}
// The same tag for every visitor and robot, only where there is publisher content: home pages, articles, guides, game
// pages and tools. Error and alias pages, blog lists, contact, terms and privacy carry no ad code (Marketing#41).
const noAdPages = new Set(['contato', 'privacidade', 'termos']);
const adsenseTag = off => off ? '' : `
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}" crossorigin="anonymous"></script>`;
function shell({ lang, title, description, canonical, alternates, robots = '', adsense, image, styles = '', extra = '', ogtype = 'website', body, langHrefs, footerYear = '2026', refresh = '', redirectScript = '' }) {
  const t = labels[lang];
  // Indexable pages ask for large image previews (Google Discover and image results); noindex pages keep their own tag.
  const head = partial('head', { title, description, canonical, alternates, robots: robots || '<meta name="robots" content="max-image-preview:large">', adsense, image, styles, extra, ogtype });
  const menu = partial('menu', { links: links(headerFor(lang), lang) });
  const languageLinks = Object.keys(langHrefs).map(l => `<a data-idioma="${l}" lang="${htmlLang[l]}" hreflang="${htmlLang[l]}" href="${langHrefs[l]}"${l === lang ? ' aria-current="page"' : ''}>${l.toUpperCase()}</a>`).join('');
  const header = partial('header', { home: byId.home.paths[lang], menu, languageLabel: t.language, languages: languageLinks, close: t.close });
  const footer = partial('footer', { year: footerYear && `${footerYear} `, footerLabel: t.footer, links: links([...menuFor(lang), 'termos'], lang) + `<a href="${discordUrl('site')}" rel="noopener">Discord</a>` });
  return `<!doctype html>\n<html lang="${htmlLang[lang]}" data-idioma="${lang}">\n<head>\n${head}${refresh}\n</head>\n<body>\n${header}<main>\n${body}\n</main>\n${footer}${redirectScript}\n</body>\n</html>\n`;
}
// A joined article (Marketing#111): GitHub Pages has no 301, so an immediate refresh with the canonical on the destination
// stands for it. Not noindex (that would drop the signal), no ad, and out of the sitemap.
function renderJoined(page) {
  const { target } = page.article;
  const to = articlePath(target);
  const title = escape(target.title);
  return shell({
    lang: page.lang, title: `${title} · Melbees`, description: escape(target.description), canonical: origin + to,
    alternates: '', adsense: '', image: origin + '/assets/og.jpg', langHrefs: selector(blog, page),
    refresh: `<meta http-equiv="refresh" content="0;url=${to}">`,
    body: `<div class="wrap editorial"><h1>${title}</h1><p><a href="${to}">${title}</a></p></div>`,
  });
}
function renderBlogPage(page) {
  if (page.kind === 'redirect') return renderJoined(page);
  const parts = headParts(blog, page);
  // Category pages are navigation: noindex, but their links are followed. An archived article is noindex (Marketing#96).
  const robots = page.kind === 'category' ? 'noindex,follow' : page.archived ? 'noindex' : '';
  return shell({
    lang: page.lang, title: escape(parts.title), description: escape(parts.description), canonical: origin + page.path,
    alternates: hreflangs(page).map(h => `<link rel="alternate" hreflang="${h.hreflang}" href="${h.href}">`).join('\n'),
    // Only an article that is still listed carries the ad.
    adsense: adsenseTag(page.kind !== 'article' || Boolean(page.archived)), robots: robots && `<meta name="robots" content="${robots}">`, image: parts.image || origin + '/assets/og.jpg', extra: parts.extra, ogtype: parts.ogtype,
    body: renderBody(blog, page), langHrefs: selector(blog, page),
  });
}
function resourceLinks(lang) {
  return `<section class="resources"><div class="wrap"><h2>${labels[lang].jogo}</h2><nav aria-label="${labels[lang].jogo}">${links(['como-jogar', 'estrategia', 'desafios', 'professores'], lang)}</nav></div></section>`;
}
// Structured data of the fixed pages (Marketing#96): the studio and the site on the home page, the game on its page, an
// Article for the guides, AboutPage and ContactPage for the institutional ones.
const plain = s => s.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
const organization = { '@type': 'Organization', '@id': `${origin}/#organization`, name: 'Melbees', alternateName: 'Melbee Games', url: `${origin}/`, email: 'contact@melbees.games', logo: { '@type': 'ImageObject', url: `${origin}/assets/icon-192.png` } };
const gameNode = lang => ({ '@type': 'VideoGame', '@id': `${origin}${byId.jogo.paths[lang]}#game`, name: 'Melbees: The Secret of Bees', url: origin + byId.jogo.paths[lang] });
const guides = new Set(['como-jogar', 'estrategia', 'desafios', 'professores', 'speedrun', 'imprensa']);
function structuredData(page, lang, { title, description }) {
  const url = origin + page.paths[lang];
  const base = { url, name: title, description, inLanguage: htmlLang[lang], dateModified: pageUpdated[page.id] };
  const org = { '@id': organization['@id'] };
  const graph = [organization];
  if (page.id === 'home') graph.push({ '@type': 'WebSite', '@id': `${origin}/#website`, url: `${origin}/`, name: 'Melbees', inLanguage: languages.map(l => htmlLang[l]), publisher: org }, { '@type': 'WebPage', ...base, isPartOf: { '@id': `${origin}/#website` }, about: org });
  else if (page.id === 'jogo') graph.push({ ...gameNode(lang), description, image: `${origin}/assets/og.jpg`, inLanguage: languages.map(l => htmlLang[l]), genre: ['Puzzle', 'Word game'], gamePlatform: ['Android', 'iOS', 'Windows', 'Web browser'], applicationCategory: 'GameApplication', operatingSystem: 'Android, iOS, Windows, Web', datePublished: '2026-10-13', author: org, publisher: org, sameAs: [...storeUrls, daily[lang]] }, { '@type': 'WebPage', ...base, mainEntity: { '@id': gameNode(lang)['@id'] } });
  else if (guides.has(page.id)) graph.push({ '@type': 'Article', headline: title, ...base, mainEntityOfPage: url, image: [origin + (page.id === 'professores' ? '/secret-of-bees/professores/og.jpg' : '/assets/og.jpg')], author: org, publisher: org, about: gameNode(lang) });
  else graph.push({ '@type': page.id === 'sobre' ? 'AboutPage' : page.id === 'contato' ? 'ContactPage' : 'WebPage', ...base, publisher: org });
  return { '@context': 'https://schema.org', '@graph': graph };
}
function render(page, lang, redirect) {
  const t = labels[lang];
  const urlPath = redirect?.path || page.paths[lang];
  const noindex = Boolean(redirect || page.noindex);
  let body = read(`_fonte/conteudo/${lang}/${page.id}.html`).trim();
  const draft = body === 'RASCUNHO: texto a caminho';
  const meta = metadata[`${page.id}/${lang}`] || {};
  // The <title> says what the page is about (Marketing#96): seoTitle, else the editorial title of the page, else the label.
  const baseTitle = page.id === '404' ? 'Melbees · 404' : meta.seoTitle || (!page.existing && meta.title) || (page.id === 'home' ? 'Melbees' : page.id === 'jogo' ? 'Melbees: The Secret of Bees' : t[page.id]);
  const title = /Melbees/.test(baseTitle) ? baseTitle : `${baseTitle} · Melbees`;
  // The body files are trusted, reviewed HTML fragments. Draft markers stay literal.
  if (draft) body = `<div class="wrap editorial"><h1>${t[page.id]}</h1><p class="draft">${escape(body)}</p></div>`;
  else if (!page.existing) body = `<article class="wrap editorial${page.tool ? ' editorial-wide' : ''}"><h1>${escape(metadata[`${page.id}/${lang}`]?.title || t[page.id])}</h1>${body}</article>`;
  if (page.id === 'home' && metadata[`home/${lang}`]?.recursos) body += '\n' + metadata[`home/${lang}`].recursos;
  if (page.id === 'home') body = body.replace(/<!--BLOG-->([\s\S]*?)<!--\/BLOG-->/g, (_, inner) => blog.has(lang) ? inner : '');
  const homeStrip = page.id === 'home' && !redirect && blog.has(lang);
  // The blog strip sits right under the hero, before the games: content first.
  if (homeStrip) { const at = body.indexOf('<section'); body = at < 0 ? body + '\n' + homeBlog(blog, lang) : body.slice(0, at) + homeBlog(blog, lang) + body.slice(at); }
  if (page.id === 'jogo' || (page.id === 'home' && !metadata[`home/${lang}`]?.recursos)) body += '\n' + resourceLinks(lang);
  if (page.id === 'desafios') body += '\n' + renderBoards(boardData, lang);
  if (page.id === 'estrategia') { const favos = boardData.boards.filter(b => b.lang === 'pt'); body = body.replace(/<!--FAVO:(\d)-->/g, (_, n) => `<figure class="board">${favos[n - 1].svg}</figure>`); }
  if (['privacidade', 'termos'].includes(page.id)) {
    const legalLang = lang === 'pt' ? 'pt-BR' : 'en';
    const legalPage = page.id === 'privacidade' ? 'privacy' : 'terms';
    body += `<div class="wrap legal-link"><p><a href="https://metalbr01.github.io/melbees-legal/secret-of-bees/${legalPage}.${legalLang}.html">${page.id === 'privacidade' ? t.legal : t.conditions}</a></p></div>`;
  }
  if (redirect) body = `<div class="wrap editorial"><h1>${t[page.id]}</h1><p><a id="redirect-target" href="${page.paths[lang]}${escape(redirect.fallback)}">${t[page.id]}</a></p></div>`;
  const alternates = [...Object.keys(page.paths).map(l => `<link rel="alternate" hreflang="${htmlLang[l]}" href="${origin}${page.paths[l]}">`), `<link rel="alternate" hreflang="x-default" href="${origin}${page.paths.pt}">`].join('\n');
  const lede = /<p class="lede">([\s\S]*?)<\/p>/.exec(body)?.[1];
  const description = meta.description ? escape(meta.description) : lede ? textOnly(lede).replaceAll('"', '&quot;') : escape(title);
  if (page.id === 'tapit' && bannedCopy.test(`${title}\n${description}\n${body}`)) throw new Error(`tapit/${lang}: texto proibido; veja o README`);
  const assets = (page.assets?.css ? `\n<link rel="stylesheet" href="${page.assets.css}">` : '') + (page.assets?.js ? `\n<script src="${page.assets.js}" defer></script>` : '');
  const head = {
    title: escape(title), description, canonical: origin + urlPath, alternates,
    robots: noindex ? '<meta name="robots" content="noindex">' : '',
    adsense: adsenseTag(noindex || noAdPages.has(page.id)),
    image: origin + (page.image || '/assets/og.jpg'),
    styles: metadata[`${page.id}/${lang}`]?.styles ? `<style>${metadata[`${page.id}/${lang}`].styles}</style>` : '',
    extra: (homeStrip ? '\n<link rel="stylesheet" href="/assets/blog.css">\n<script src="/assets/blog.js" defer></script>' : '') + assets + (noindex ? '' : '\n' + jsonScript(structuredData(page, lang, { title, description: plain(description) }))),
  };
  // These redirects are aliases only. Language preferences never trigger navigation.
  const redirectScript = redirect ? `<script>(function(){var a=document.getElementById("redirect-target");a.href=${JSON.stringify(page.paths[lang])}+(location.search||${JSON.stringify(redirect.fallback)})+location.hash;location.replace(a.href)})();</script>` : '';
  const refresh = redirect ? `<meta http-equiv="refresh" content="0;url=${page.paths[lang]}${escape(redirect.fallback)}">` : '';
  return shell({ lang, ...head, body, langHrefs: page.paths, footerYear: page.footerYear, refresh, redirectScript });
}
const outputs = new Map();
for (const page of pages) for (const lang of Object.keys(page.paths)) outputs.set(filename(page.paths[lang]), render(page, lang));
for (const redirect of redirects) outputs.set(filename(redirect.path), render(byId[redirect.id], 'pt', redirect));
const fixedCount = outputs.size;
for (const page of blogPages) outputs.set(page.file, renderBlogPage(page));
for (const lang of blog.langs) outputs.set(filename(feedPath(lang)), renderFeed(blog, lang));
const sitemap = pages.filter(page => !page.noindex).flatMap(page => Object.keys(page.paths).map(lang => {
  const alts = [...Object.keys(page.paths).map(l => `<xhtml:link rel="alternate" hreflang="${htmlLang[l]}" href="${origin}${page.paths[l]}"/>`), `<xhtml:link rel="alternate" hreflang="x-default" href="${origin}${page.paths.pt}"/>`].join('');
  return `  <url><loc>${origin}${page.paths[lang]}</loc><lastmod>${pageUpdated[page.id]}</lastmod>${alts}</url>`;
}));
outputs.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[...sitemap, ...sitemapEntries(blogPages)].join('\n')}\n</urlset>\n`);
// Search crawlers (classic and AI search) are named and welcome; training crawlers follow the generic rule (allowed; the Owner may change it).
const searchBots = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot'];
const robotsRules = 'Allow: /\nDisallow: /kit/\nDisallow: /_fonte/\nDisallow: /tests/\n';
outputs.set('robots.txt', `${[...searchBots, '*'].map(b => `User-agent: ${b}\n${robotsRules}`).join('\n')}\nSitemap: ${origin}/sitemap.xml\n`);

// Everything above rendered without error, so only now touch the disk. Blog output left by an earlier run
// (an article since unpublished, a series or page that no longer exists) is removed: only *.html and feed.xml
// under the exact blog directories, never a symlink, never anything else.
function pruneBlog(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) { pruneBlog(full); if (!fs.readdirSync(full).length) fs.rmdirSync(full); }
    else if ((entry.name.endsWith('.html') || entry.name === 'feed.xml') && !outputs.has(path.relative(root, full).split(path.sep).join('/'))) fs.unlinkSync(full);
  }
}
// A symlink or junction anywhere on a blog output path would redirect writes elsewhere: refuse before any mutation.
for (const file of outputs.keys()) {
  if (!/(^|\/)blog\//.test(file)) continue;
  let cur = root;
  for (const part of file.split('/')) {
    cur = path.join(cur, part);
    if (fs.existsSync(cur) && fs.lstatSync(cur).isSymbolicLink()) throw new Error(`${path.relative(root, cur)} é um link simbólico; o gerador não escreve através de links`);
  }
}
for (const lang of languages) {
  const dir = path.join(root, blogBase(lang).slice(1, -1));
  if (path.relative(root, dir).startsWith('..') || !fs.existsSync(dir) || fs.lstatSync(dir).isSymbolicLink()) continue;
  pruneBlog(dir);
  if (!fs.readdirSync(dir).length) fs.rmdirSync(dir);
}
for (const [file, text] of outputs) write(file, text);
const blogCount = blogPages.length;
console.log(`Generated ${fixedCount} HTML pages and sitemap.${blogCount ? ` Blog: ${blogCount} pages in ${blog.langs.join(', ')}, ${blog.langs.length} feeds.` : ''}`);

