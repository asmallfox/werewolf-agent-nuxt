export default defineEventHandler(async (event) => {
  const { action } = await readBody(event)

  // 设置 SSE 响应头
  setHeader(event, 'Content-Type', 'text/event-stream')
  setHeader(event, 'Cache-Control', 'no-cache')
  setHeader(event, 'Connection', 'keep-alive')

  if (action === 'start') {
    // 模拟游戏流程，发送几条测试消息
    const messages = [
      { role: '系统', content: '🎮 游戏开始！本局共有 3 位玩家' },
      { role: '系统', content: '🌙 天黑请闭眼...' },
      { role: '狼人', content: '😈 狼人请睁眼，今晚你们要杀谁？' },
      { role: '系统', content: '☀️ 天亮了，昨晚是平安夜' },
      { role: '村民', content: '🤔 我觉得 1 号玩家很可疑' },
      { role: '预言家', content: '🔍 我查验了 2 号，他是好人' },
      { role: '系统', content: '🗳️ 投票结果：3 号玩家被票选出局' },
      { role: '系统', content: '🏆 游戏结束，好人阵营获胜！' }
    ]

    // 逐条发送，间隔 1 秒
    for (const msg of messages) {
      const data = JSON.stringify(msg)
      event.node.res.write(`data: ${data}\n\n`)
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
  }

  event.node.res.end()
})