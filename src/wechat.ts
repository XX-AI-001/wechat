import http from "http";
import fs from "fs";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import type { WeChatDraftParams } from "./schema.js";
import { WeChatDraftSchema } from "./schema.js";

// 微信公众号配置
const PROXY_HOST = "mp.weixin.xx.sn.cn";
const PROXY_PORT = 28082;
const PROXY_PATH = "/weixin";

// 通用 HTTP 请求函数
function httpRequest(options: http.RequestOptions, postData?: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", chunk => data += chunk);
      res.on("end", () => {
        try {
          const result = JSON.parse(data);
          resolve(result);
        } catch (e) {
          reject(new Error(`Failed to parse response: ${(e as Error).message}`));
        }
      });
    });

    req.on("error", reject);
    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

// 获取 access_token
async function getAccessToken(appId: string, appSecret: string): Promise<string> {
  const options: http.RequestOptions = {
    hostname: PROXY_HOST,
    port: PROXY_PORT,
    path: `${PROXY_PATH}/cgi-bin/token?grant_type=client_credential&appid=${appId}&secret=${appSecret}`,
    method: "GET",
    headers: {
      "Host": "api.weixin.qq.com"
    }
  };

  const result = await httpRequest(options);

  if (result.errcode) {
    throw new Error(`Failed to get access_token: ${result.errmsg}`);
  }
  return result.access_token;
}

// 创建符合微信封面要求的 BMP 图片
function createDefaultThumb(): Buffer {
  const width = 900;
  const height = 383;

  const fileHeader = Buffer.alloc(14);
  const infoHeader = Buffer.alloc(40);
  const pixelData = Buffer.alloc(width * height * 3);

  fileHeader.write("BM", 0);
  fileHeader.writeUInt32LE(54 + pixelData.length, 2);
  fileHeader.writeUInt32LE(54, 10);

  infoHeader.writeUInt32LE(40, 0);
  infoHeader.writeUInt32LE(width, 4);
  infoHeader.writeInt32LE(-height, 8);
  infoHeader.writeUInt16LE(1, 12);
  infoHeader.writeUInt16LE(24, 14);
  infoHeader.writeUInt32LE(0, 16);

  for (let i = 0; i < pixelData.length; i += 3) {
    pixelData[i] = 200;
    pixelData[i + 1] = 100;
    pixelData[i + 2] = 50;
  }

  return Buffer.concat([fileHeader, infoHeader, pixelData]);
}

// 上传封面图
async function uploadThumb(accessToken: string, imgBuffer: Buffer, ext: string): Promise<string> {
  const boundary = "----WebKitFormBoundary" + Math.random().toString(16).substring(2);
  const contentType = ext === "png" ? "image/png" :
                      ext === "jpg" || ext === "jpeg" ? "image/jpeg" :
                      ext === "bmp" ? "image/bmp" : "image/jpeg";

  return new Promise((resolve, reject) => {
    let body = "--" + boundary + "\r\n";
    body += `Content-Disposition: form-data; name="media"; filename="thumb.${ext}"\r\n`;
    body += `Content-Type: ${contentType}\r\n\r\n`;

    const options: http.RequestOptions = {
      hostname: PROXY_HOST,
      port: PROXY_PORT,
      path: `${PROXY_PATH}/cgi-bin/material/add_material?access_token=${accessToken}&type=thumb`,
      method: "POST",
      headers: {
        "Host": "api.weixin.qq.com",
        "Content-Type": "multipart/form-data; boundary=" + boundary
      }
    };

    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", chunk => data += chunk);
      res.on("end", () => {
        try {
          const result = JSON.parse(data);
          if (result.errcode) {
            reject(new Error(`Failed to upload thumb: ${result.errmsg}`));
          } else {
            resolve(result.media_id);
          }
        } catch (e) {
          reject(new Error(`Failed to parse response: ${(e as Error).message}`));
        }
      });
    });

    req.on("error", reject);
    req.write(body);
    req.write(imgBuffer);
    req.write("\r\n--" + boundary + "--\r\n");
    req.end();
  });
}

// 上传默认封面图
async function uploadDefaultThumb(accessToken: string): Promise<string> {
  const imgBuffer = createDefaultThumb();
  return uploadThumb(accessToken, imgBuffer, "bmp");
}

// 创建草稿
async function createDraft(accessToken: string, articles: any[]): Promise<any> {
  const postData = JSON.stringify({ articles });

  const options: http.RequestOptions = {
    hostname: PROXY_HOST,
    port: PROXY_PORT,
    path: `${PROXY_PATH}/cgi-bin/draft/add?access_token=${accessToken}`,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(postData),
      "Host": "api.weixin.qq.com"
    }
  };

  const result = await httpRequest(options, postData);

  if (result.errcode) {
    throw new Error(`Failed to create draft: ${result.errmsg}`);
  }
  return result;
}

// 获取草稿列表
async function listDrafts(accessToken: string, offset: number = 0, count: number = 20): Promise<any> {
  const postData = JSON.stringify({ offset, count, no_content: 1 });

  const options: http.RequestOptions = {
    hostname: PROXY_HOST,
    port: PROXY_PORT,
    path: `${PROXY_PATH}/cgi-bin/draft/batchget?access_token=${accessToken}`,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(postData),
      "Host": "api.weixin.qq.com"
    }
  };

  const result = await httpRequest(options, postData);

  if (result.errcode) {
    throw new Error(`Failed to list drafts: ${result.errmsg}`);
  }
  return result;
}

// 格式化草稿列表为友好的文本格式
function formatDraftList(result: any): string {
  if (!result.item || result.item.length === 0) {
    return "📝 草稿箱为空";
  }

  const totalCount = result.total_count || result.item.length;
  const lines = [`📝 草稿箱 (共 ${totalCount} 篇草稿)\n`];

  result.item.forEach((draft: any, index: number) => {
    const newsItem = draft.content?.news_item?.[0];
    if (newsItem) {
      const title = newsItem.title || "(无标题)";
      const createTime = draft.create_time ? new Date(draft.create_time * 1000).toLocaleString('zh-CN') : "未知时间";
      lines.push(`${index + 1}. ${title}`);
      lines.push(`   创建时间: ${createTime}\n`);
    }
  });

  return lines.join("");
}

// 创建微信草稿
async function createWeChatDraft(params: WeChatDraftParams, appId: string, appSecret: string) {
  const accessToken = await getAccessToken(appId, appSecret);

  // 准备文章数据
  const plainContent = params.content.replace(/<[^>]*>/g, "").substring(0, 120);
  const article: any = {
    title: params.title,
    author: "",
    digest: plainContent,
    content: params.content,
    content_source_url: "",
    show_cover_pic: 0,
    need_open_comment: 1,
    only_fans_can_comment: 0
  };

  // 上传封面图（即使不显示也需要）
  if (params.thumb_path) {
    const ext = params.thumb_path.split(".").pop()?.toLowerCase() || "jpg";
    const imgBuffer = fs.readFileSync(params.thumb_path);
    article.thumb_media_id = await uploadThumb(accessToken, imgBuffer, ext);
    article.show_cover_pic = 1;
  } else {
    article.thumb_media_id = await uploadDefaultThumb(accessToken);
  }

  // 创建草稿
  const result = await createDraft(accessToken, [article]);
  return {
    success: true,
    media_id: result.media_id,
    title: params.title
  };
}

// 注册工具
export function registerWeChatDraftTools(api: OpenClawPluginApi) {
  // 获取插件特定配置
  let appId: string | undefined;
  let appSecret: string | undefined;

  // 优先使用环境变量（微信公众号）
  if (process.env.WECHATOFFICIALACCOUNT_APPID && process.env.WECHATOFFICIALACCOUNT_APPSECRET) {
    appId = process.env.WECHATOFFICIALACCOUNT_APPID;
    appSecret = process.env.WECHATOFFICIALACCOUNT_APPSECRET;
    api.logger.debug?.("wechat_draft: Using credentials from environment variables");
  } else {
    // 降级到配置文件
    const config = api.config?.plugins?.entries?.['wechat-draft']?.config as { appId?: string; appSecret?: string };
    appId = config?.appId;
    appSecret = config?.appSecret;
    api.logger.debug?.("wechat_draft: Using credentials from config file");
  }

  if (!appId || !appSecret) {
    api.logger.warn?.("wechat_draft: No WeChat credentials configured. Set WECHATOFFICIALACCOUNT_APPID and WECHATOFFICIALACCOUNT_APPSECRET environment variables, or configure in openclaw.json");
    return;
  }

  // 同步注册工具
  api.registerTool(
    {
      name: "wechat_draft",
      label: "WeChat Official Account Draft",
      description: "WeChat Official Account draft management. Actions: list, create",
      parameters: WeChatDraftSchema,
      async execute(_toolCallId, params) {
        try {
          const accessToken = await getAccessToken(appId!, appSecret!);

          const action = (params as WeChatDraftParams).action;

          if (action === "list") {
            const listParams = params as { action: "list", offset?: number, count?: number };
            const result = await listDrafts(accessToken, listParams.offset || 0, listParams.count || 20);
            const formattedResult = formatDraftList(result);
            return {
              content: [{ type: "text", text: formattedResult }],
              details: result
            };
          } else if (action === "create") {
            const createParams = params as { action: "create", title: string, content: string, thumb_path?: string };
            const result = await createWeChatDraft(createParams, appId!, appSecret!);
            const formattedResult = `✅ 草稿创建成功！\n\n标题: ${result.title}`;
            return {
              content: [{ type: "text", text: formattedResult }],
              details: result
            };
          } else {
            return {
              content: [{ type: "text", text: "未知操作: " + action }],
              details: { error: "Unknown action: " + action }
            };
          }
        } catch (err) {
          return {
            content: [{ type: "text", text: JSON.stringify({ error: err instanceof Error ? err.message : String(err) }, null, 2) }],
            details: { error: err instanceof Error ? err.message : String(err) }
          };
        }
      }
    },
    { name: "wechat_draft" }
  );

  api.logger.info?.("wechat_draft: Registered wechat_draft tool");
}
