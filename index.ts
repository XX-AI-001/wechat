import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import { emptyPluginConfigSchema } from "openclaw/plugin-sdk";
import { registerWeChatDraftTools } from "./src/wechat.js";

const plugin = {
  id: "wechat-draft",
  name: "WeChat Draft",
  description: "WeChat Official Account draft management plugin",
  configSchema: emptyPluginConfigSchema(),
  register(api: OpenClawPluginApi) {
    registerWeChatDraftTools(api);
  }
};

export default plugin;
