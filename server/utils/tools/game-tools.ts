import { tool } from '@langchain/core/tools'
import { z } from 'zod'

// 公开发言工具
export const speakTool = tool(
  async ({ message }) => {
    return JSON.stringify({ success: true, message })
  },
  {
    name: 'speak',
    description: '在白天讨论阶段公开发言，向所有人表达你的观点、怀疑或辩护',
    schema: z.object({
      message: z.string().describe('你要说的话，不超过200字')
    })
  }
)

// 投票工具
export const voteTool = tool(
  async ({ targetId, reason }) => {
    return JSON.stringify({
      success: true,
      vote: targetId,
      reason
    })
  },
  {
    name: 'vote',
    description: '在投票阶段投出一票，选择你认为最有嫌疑的玩家',
    schema: z.object({
      targetId: z.number().describe('你要投票的玩家编号（1-6）'),
      reason: z.string().describe('你投票的理由')
    })
  }
)

// 狼人杀戮工具
export const killTool = tool(
  async ({ targetId }) => {
    return JSON.stringify({
      success: true,
      kill: targetId,
      message: `选择杀死 ${targetId} 号玩家`
    })
  },
  {
    name: 'kill',
    description: '狼人在夜晚选择要杀害的玩家',
    schema: z.object({
      targetId: z.number().describe('你要杀害的玩家编号（1-6）')
    })
  }
)

// 预言家查验工具
export const investigateTool = tool(
  async ({ targetId }) => {
    // 实际结果由游戏引擎注入
    return JSON.stringify({
      success: true,
      targetId,
      message: `查验了 ${targetId} 号玩家`
    })
  },
  {
    name: 'investigate',
    description: '预言家在夜晚查验一名玩家的真实身份',
    schema: z.object({
      targetId: z.number().describe('你要查验的玩家编号（1-6）')
    })
  }
)

// 女巫救人或毒人工具
export const witchSaveTool = tool(
  async () => {
    return JSON.stringify({
      success: true,
      action: 'save',
      message: '使用解药救人'
    })
  },
  {
    name: 'save',
    description: '女巫使用解药救活今晚被狼人杀害的玩家',
    schema: z.object({})
  }
)

export const witchPoisonTool = tool(
  async ({ targetId }) => {
    return JSON.stringify({
      success: true,
      action: 'poison',
      targetId,
      message: `使用毒药毒杀 ${targetId} 号玩家`
    })
  },
  {
    name: 'poison',
    description: '女巫使用毒药毒杀一名玩家（整局只能用一次）',
    schema: z.object({
      targetId: z.number().describe('你要毒杀的玩家编号（1-6）')
    })
  }
)

// 根据角色返回工具列表
export function getToolsForRole(role: string) {
  const common = [speakTool, voteTool]
  
  switch (role) {
    case '狼人':
      return [...common, killTool]
    case '预言家':
      return [...common, investigateTool]
    case '女巫':
      return [...common, witchSaveTool, witchPoisonTool]
    default:
      return common
  }
}