# typogrammarwriter.free.je — deployment

`upload/` is the canonical deploy set: its contents mirror `htdocs/` on the
server exactly, one-to-one, nothing extra.

## Deploying

The InfinityFree web file manager (filemanager.ai) refuses all writes to this
account. Use FTP instead:

- host `ftpupload.net`, port 21
- user `if0_42698490`
- web root `htdocs`

Drag everything from `upload/` into `htdocs/`. Dot-files count — `.htaccess`
must go too.

If the site returns 500 after deploying, `.htaccess` is the cause. Rename it to
`htaccess.bak` on the server to restore the site instantly.

## Verify after deploying

| Test | Expected |
|---|---|
| `http://typogrammarwriter.free.je/` | 301 to https |
| `/index.html` | 301 to `/` |
| `/no-such-page` | custom 404 page, status 404 |
| `/robots.txt`, `/sitemap.xml`, `/llms.txt` | plain text / XML |
| `/og-image.png` | 1200x630 raccoon social card |

## Known limitations on this host

**GPTBot is blocked.** InfinityFree serves a JavaScript anti-bot challenge to
unrecognized crawlers. Googlebot and Bingbot are whitelisted; GPTBot gets a hard
403, so ChatGPT cannot read `llms.txt` here. Only a host change fixes it.

**PNGs are re-encoded by the host.** Served image bytes differ from what you
upload. Dimensions and appearance are unaffected.

**`styles.css` is a reconstruction.** The original was lost from the server on
2026-09-17 with no backup. The current file was rebuilt from the class names in
the HTML. Replace it if the original ever turns up.

## Brand assets

`../brand/` holds the raccoon masters — 1024px logo, dark/light variants, the
1920x1080 OG image, and every icon size. Source them from there rather than
re-exporting.
