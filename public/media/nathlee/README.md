# Local media for Discover

Prepared media for real posts lives in this folder as:

```
POST_ID.jpg     POST_ID.png     POST_ID.webp
POST_ID.mp4     POST_ID.webm
```

`POST_ID` is the id from the original post URL (for example
`2131812070345920767`). A file is only ever displayed when the matching entry in
`lib/discoverMedia.ts` has `permissionConfirmed: true`.

Rules:

- `permissionConfirmed` starts as `false` for every entry and is never set
  automatically.
- A filename that matches a post id is **not** permission. Only the original
  creator's explicit approval changes the flag.
- Until then the post keeps its official platform embed, and any file here is
  ignored.
- Media is shown at its natural aspect ratio, uncropped, with no header of its
  own. Videos start muted.

## Thumbnails

Remote thumbnails are resolved at runtime from free, official metadata only
(platform oEmbed, then Open Graph tags on the public post page) and are never
saved here - the platform's own image URL is referenced.

For an approved **local video**, the server can generate a cached JPEG poster
with FFmpeg into `thumbs/POST_ID.jpg`. This only runs when that exact entry is
`permissionConfirmed: true`, the file exists, and FFmpeg is installed; nothing
is generated automatically.

