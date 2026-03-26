import { Type, type Static } from "@sinclair/typebox";

export const WeChatDraftSchema = Type.Union([
  Type.Object({
    action: Type.Literal("list"),
    offset: Type.Optional(Type.Number({ description: "Offset for pagination (default: 0)" })),
    count: Type.Optional(Type.Number({ description: "Number of items to retrieve (default: 20)" }))
  }),
  Type.Object({
    action: Type.Literal("create"),
    title: Type.String({ description: "Article title" }),
    content: Type.String({ description: "Article content (HTML or markdown)" }),
    thumb_path: Type.Optional(Type.String({ description: "Optional thumbnail image path" }))
  })
]);

export type WeChatDraftParams = Static<typeof WeChatDraftSchema>;
