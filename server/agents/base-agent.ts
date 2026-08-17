import { ChatOpenAI } from "@langchain/openai";
import { createAgent } from "langchain";
import { MemorySaver } from "@langchain/langgraph";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { getToolsForRole } from "../utils/tools/game-tools";

export class BaseAgent {
  protected agent: any;
  protected config: { configurable: { thread_id: string } };
  protected memory: MemorySaver;

  constructor(
    protected name: string,
    protected role: string,
    protected systemPrompt: string
  ) {
    this.memory = new MemorySaver();
    this.config = {
      configurable: { thread_id: `${role}-${name}-${Date.now()}` },
    };

    const model = new ChatOpenAI({
      // model: "deepseek-r1-0528-qwen3-8b",
      model: "qwen2.5-7b-instruct-1m",
      temperature: 0.7,
      configuration: {
        baseURL: "http://127.0.0.1:1234/v1",
        apiKey: "not-key-lm-studio",
      },
    });

    const roleTools = getToolsForRole(role);

    this.agent = createAgent({
      model,
      tools: roleTools,
      systemPrompt: this.systemPrompt,
      checkpointer: this.memory,
    });
  }

  async think(
    input: string,
    extraContext?: string
  ): Promise<{ content: string; thoughts: string[] }> {
    try {
      const fullInput = extraContext
        ? `${extraContext}\n\n当前情况：${input}`
        : input;

      const result = await this.agent.invoke(
        { messages: [new HumanMessage(fullInput)] },
        this.config
      );

      const thoughts: string[] = [];

      // 提取工具调用信息作为"思考"
      for (const msg of result.messages) {
        if (msg.type === "ai" && msg.tool_calls?.length) {
          for (const tc of msg.tool_calls) {
            thoughts.push(`→ 调用工具: ${tc.name}(${JSON.stringify(tc.args)})`);
          }
        }
      }

      const lastMessage = result.messages[result.messages.length - 1];
      return {
        content:
          typeof lastMessage.content === "string"
            ? lastMessage.content
            : JSON.stringify(lastMessage.content),
        thoughts,
      };
    } catch (error) {
      console.error(`${this.name} 思考出错:`, error);
      return {
        content: `${this.name} 陷入了沉思...`,
        thoughts: [],
      };
    }
  }
}
