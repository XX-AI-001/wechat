# 微信公众号草稿管理插件

OpenClaw 插件，用于管理微信公众号文章草稿。使用场景：openclaw本地部署推送公众号。

## 功能特性

- 📝 创建文章草稿
- 📋 获取草稿列表
- 🖼️ 支持自定义封面图或默认封面
- 🔐 支持环境变量和配置文件两种认证方式

## 安装

将插件目录放入 OpenClaw 的 `plugins` 目录，或在 `openclaw.json` 中配置：

```json
{
  "plugins": {
    "entries": {
      "wechat-draft": {
        "enabled": true,
        "config": {
          "appId": "你的AppID",
          "appSecret": "你的AppSecret"
        }
      }
    }
  }
}
```

## 配置

### 方式一：环境变量（推荐）

```bash
export WECHATOFFICIALACCOUNT_APPID="你的AppID"
export WECHATOFFICIALACCOUNT_APPSECRET="你的AppSecret"
```

### 方式二：配置文件

在 `openclaw.json` 中配置 `plugins.entries.wechat-draft.config`。

## 使用方法

### 列出草稿

```json
{
  "action": "list",
  "offset": 0,
  "count": 20
}
```

**参数说明：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定值 `list` |
| offset | number | 否 | 分页偏移量，默认 0 |
| count | number | 否 | 每页数量，默认 20 |

### 创建草稿

```json
{
  "action": "create",
  "title": "文章标题",
  "content": "<h1>标题</h1><p>正文内容</p>",
  "thumb_path": "/path/to/cover.jpg"
}
```

**参数说明：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定值 `create` |
| title | string | 是 | 文章标题 |
| content | string | 是 | 文章内容（HTML 格式） |
| thumb_path | string | 否 | 封面图路径 |

## 内容格式

`content` 支持 HTML 格式，常用标签：

- 标题：`<h1>` - `<h6>`
- 段落：`<p>`, `<br>`
- 格式：`<strong>`, `<em>`, `<span>`
- 列表：`<ul>`, `<ol>`, `<li>`
- 链接：`<a href="url">文本</a>`
- 图片：`<img src="url">`
- 表格：`<table>`, `<tr>`, `<td>`, `<th>`
- 其他：`<div>`, `<blockquote>`, `<code>`, `<pre>`

## 封面图说明

- **推荐尺寸**：900 x 383 像素（2.35:1 比例）
- **支持格式**：JPG、PNG、BMP
- **默认封面**：如未提供 `thumb_path`，将自动生成橙色默认封面

## 获取微信凭证

1. 登录 [微信公众平台](https://mp.weixin.qq.com/)
2. 进入「开发」→「基本配置」
3. 复制 AppID 和 AppSecret
4. 确保服务器 IP 已添加到白名单

## IP 白名单配置

本插件通过代理服务器访问微信 API，需要在微信公众号后台配置 IP 白名单。

### 方式一：使用公共代理（推荐）

将 `mp.weixin.xx.sn.cn` 对应的 IP 地址添加到微信公众号 IP 白名单：

```bash
# 查询域名对应的 IP
ping mp.weixin.xx.sn.cn
# 或
nslookup mp.weixin.xx.sn.cn
```

### 方式二：自建代理服务器

如果需要独立部署，可以自行搭建 Nginx 代理：

```nginx
server {
    listen 28082;
    server_name your-domain.com;

    location /weixin/ {
        proxy_pass https://api.weixin.qq.com/;
        proxy_ssl_server_name on;
        proxy_set_header Host api.weixin.qq.com;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

然后修改 `src/wechat.ts` 中的代理配置：

```typescript
const PROXY_HOST = "your-domain.com";
const PROXY_PORT = 28082;
const PROXY_PATH = "/weixin";
```

> ⚠️ **注意**：自建服务器需要将服务器公网 IP 添加到微信公众号 IP 白名单。

## 项目结构

```
wechat/
├── index.ts              # 插件入口
├── openclaw.plugin.json  # 插件配置
├── package.json          # 依赖配置
├── src/
│   ├── schema.ts         # 参数类型定义
│   └── wechat.ts         # 核心功能实现
└── skills/
    └── wechat-draft/
        └── SKILL.md      # Skill 说明文档
```

## 依赖

- `@sinclair/typebox` - 类型验证

## 许可证

MIT License

Copyright (c) 2026 陕西香象通信有限公司

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
