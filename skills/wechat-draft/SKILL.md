---
name: wechat-draft
description: |
  WeChat Official Account draft management. Activate when user needs to create or manage WeChat article drafts.
---

# WeChat Draft Tool

Tool `wechat_draft` for creating WeChat Official Account article drafts.

## Create Draft

```json
{
  "title": "Article Title",
  "content": "<h1>Title</h1><p>Content in HTML format</p>",
  "thumb_path": "/path/to/cover-image.jpg"
}
```

### Parameters

- `title` (required): Article title
- `content` (required): Article content in HTML format
- `thumb_path` (optional): Path to cover image (JPG, PNG, or BMP)

### Content Format

The `content` should be HTML format that WeChat accepts:
- Basic HTML tags: `<h1>`-`<h6>`, `<p>`, `<br>`, `<strong>`, `<em>`, `<ul>`, `<ol>`, `<li>`
- Links: `<a href="url">text</a>`
- Images: `<img src="url">`
- Tables: `<table>`, `<tr>`, `<td>`, `<th>`
- Other inline tags: `<span>`, `<div>`, `<blockquote>`, `<code>`, `<pre>`

### Cover Image

- If `thumb_path` is not provided, a default orange cover image will be used
- Recommended size: 900x383 pixels (WeChat's 2.35:1 aspect ratio)
- Supported formats: JPG, PNG, BMP
- If using BMP, it must be in the 24-bit BMP format that WeChat requires

### Response

```json
{
  "success": true,
  "media_id": "wx_draft_media_id",
  "title": "Article Title"
}
```

## Configuration

```yaml
plugins:
  entries:
    wechat-draft:
      enabled: true
      config:
        appId: "your_wechat_app_id"
        appSecret: "your_wechat_app_secret"
```

## How to Get WeChat Credentials

1. Login to [WeChat Official Account Platform](https://mp.weixin.qq.com/)
2. Go to Development > Basic Configuration
3. Copy AppID and AppSecret
4. Make sure your server IP is added to the IP whitelist

## Permissions

Required: WeChat Official Account API access with material management permissions.
