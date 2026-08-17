import { GameEngine } from "../utils/engine/game-engine";
import { VillagerAgent } from "../agents/villager";
import { WerewolfAgent } from "../agents/werewolf";
import { SeerAgent } from "../agents/seer";
import { WitchAgent } from "../agents/witch";
import { humanActionQueue } from "../utils/human-action-queue";

const DEBUG = true;

export default defineEventHandler(async (event) => {
  const method = event.node.req.method;
  const url = event.node.req.url || "";

  // 处理真人操作提交
  if (method === "POST" && url.includes("/human-action")) {
    const body = await readBody(event);
    const { response, targetId } = body;

    for (const [key, value] of humanActionQueue.entries()) {
      value.resolve({ response, targetId: targetId || null });
      humanActionQueue.delete(key);
      break;
    }

    return { success: true };
  }

  // 正常游戏流
  const {
    action,
    playerCount = 6,
    humanRole,
    humanName,
  } = await readBody(event);

  setHeader(event, "Content-Type", "text/event-stream");
  setHeader(event, "Cache-Control", "no-cache");
  setHeader(event, "Connection", "keep-alive");
  setHeader(event, "Access-Control-Allow-Origin", "*");

  if (action === "start") {
    const aiNames = ["张三", "李四", "王五", "赵六", "钱七", "孙八"];
    const names = aiNames.slice(0, playerCount - (humanRole ? 1 : 0));

    if (humanRole && humanName) {
      names.push(humanName);
    }

    const engine = new GameEngine(
      names,
      humanRole ? { role: humanRole, name: humanName } : undefined
    );

    const agents = engine.state.players.map((player) => {
      if (player.isHuman) return null;
      switch (player.role) {
        case "狼人":
          return new WerewolfAgent(player.name);
        case "预言家":
          return new SeerAgent(player.name);
        case "女巫":
          return new WitchAgent(player.name);
        default:
          return new VillagerAgent(player.name);
      }
    });

    const getAgent = (id: number) => agents[id - 1];
    const humanId = engine.state.humanPlayerId;

    // 发送初始状态
    await pushState(event, engine);
    await sleep(500);

    // 游戏开始公告
    await pushLog(event, engine, {
      round: 0,
      phase: "intro",
      content: `🎮 游戏开始！共 ${engine.state.players.length} 位玩家`,
      type: "system",
    });
    await sleep(1000);

    // 显示角色分配（只告诉真人他的角色）
    if (humanId) {
      const humanPlayer = engine.state.players.find((p) => p.id === humanId);
      await pushLog(event, engine, {
        round: 0,
        phase: "intro",
        content: `🎭 你的身份是：【${humanPlayer?.role}】`,
        type: "system",
      });
      await sleep(1500);
    }

    // 主游戏循环
    while (engine.state.round < 5) {
      engine.nextRound();
      await pushState(event, engine);

      // ===== 夜晚阶段 =====
      await pushLog(event, engine, {
        round: engine.state.round,
        phase: "night",
        content: "🌙 天黑请闭眼...",
        type: "system",
      });
      await sleep(1200);

      // ---- 狼人行动 ----
      const wolves = engine.getWolves();
      if (wolves.length > 0) {
        await pushLog(event, engine, {
          round: engine.state.round,
          phase: "night",
          content: "🐺 狼人请睁眼，选择今晚的猎物...",
          type: "system",
        });

        const aliveTargets = engine
          .getAlivePlayers()
          .filter((p) => p.role !== "狼人")
          .map((p) => ({ id: p.id, name: p.name }));

        let killedId: number | null = null;

        for (const wolf of wolves) {
          if (wolf.isHuman) {
            await requestHumanAction(event, engine, {
              action: "kill",
              prompt: "你是狼人，今晚要杀谁？",
              context: `你是狼人，你的同伴是：${wolves
                .filter((w) => w.id !== wolf.id)
                .map((w) => `${w.id}号(${w.name})`)
                .join("、")}`,
              options: aliveTargets,
            });

            const result = await waitForHumanResponse();

            if (result.targetId) {
              killedId = result.targetId;
              const target = engine.state.players.find(
                (p) => p.id === killedId
              );

              await pushLog(event, engine, {
                round: engine.state.round,
                phase: "night",
                playerId: wolf.id,
                playerName: `${wolf.name}（你）`,
                content: `【${wolf.name}】选择杀死 ${killedId} 号（${target?.name}）`,
                type: "action",
              });
            }
          } else {
            const agent = getAgent(wolf.id);
            const targetsStr = aliveTargets
              .map((t) => `${t.id}号(${t.name})`)
              .join(", ");

            const result = await agent.think(
              `你是狼人。可选猎物：${targetsStr}。今晚杀谁？考虑谁对你们威胁最大。`
            );

            if (aliveTargets.length > 0) {
              const victim =
                aliveTargets[Math.floor(Math.random() * aliveTargets.length)];
              killedId = victim.id;

              await pushLog(event, engine, {
                round: engine.state.round,
                phase: "night",
                playerId: wolf.id,
                playerName: wolf.name,
                content: `【${wolf.name}】${result.content}`,
                type: "action",
              });
            }
          }
          await sleep(1500);
        }

        // 执行击杀
        if (killedId) {
          engine.killPlayer(killedId);
          engine.state.killedTonight = killedId;

          const victim = engine.state.players.find((p) => p.id === killedId);

          await pushLog(event, engine, {
            round: engine.state.round,
            phase: "night",
            playerId: killedId,
            playerName: victim?.name || "未知",
            role: victim?.role || "未知",
            content: `💀 ${victim?.name}(${killedId}号) 被狼人袭击`,
            type: "death",
          });

          await pushState(event, engine);
        } else {
          engine.state.killedTonight = null;
          await pushState(event, engine);
        }
      }

      // ---- 预言家行动 ----
      const seer = engine.getSeer();
      if (seer) {
        await pushLog(event, engine, {
          round: engine.state.round,
          phase: "night",
          content: "🔮 预言家请睁眼，选择要查验的玩家...",
          type: "system",
        });

        const aliveTargets = engine
          .getAlivePlayers()
          .filter((p) => p.id !== seer.id)
          .map((p) => ({ id: p.id, name: p.name }));

        if (seer.isHuman) {
          await requestHumanAction(event, engine, {
            action: "investigate",
            prompt: "你是预言家，今晚要查验谁的身份？",
            context: "",
            options: aliveTargets,
          });

          const result = await waitForHumanResponse();

          const realRole = result.targetId
            ? engine.seerInvestigate(result.targetId)
            : "未知";

          await pushLog(event, engine, {
            round: engine.state.round,
            phase: "night",
            playerId: seer.id,
            playerName: `${seer.name}（你）`,
            content: `【${seer.name}】查验结果：${result.targetId}号 的真实身份是【${realRole}】`,
            type: "action",
          });
        } else {
          const agent = getAgent(seer.id);
          const targetsStr = aliveTargets
            .map((t) => `${t.id}号(${t.name})`)
            .join(", ");

          const result = await agent.think(
            `你是预言家。可选查验目标：${targetsStr}。查谁？`
          );

          const targetId =
            Math.floor(Math.random() * engine.state.players.length) + 1;
          const realRole = engine.seerInvestigate(targetId);

          await pushLog(event, engine, {
            round: engine.state.round,
            phase: "night",
            playerId: seer.id,
            playerName: seer.name,
            content: `【${seer.name}】${result.content}\n📋 查验结果：${targetId}号 的真实身份是【${realRole}】`,
            type: "action",
          });
        }
        await sleep(1500);
      }

      // ---- 女巫行动 ----
      const witch = engine.getWitch();
      if (witch && engine.state.killedTonight) {
        const victim = engine.state.players.find(
          (p) => p.id === engine.state.killedTonight
        );

        await pushLog(event, engine, {
          round: engine.state.round,
          phase: "night",
          content: `🧙 女巫请睁眼... 今晚 ${victim?.name}(${victim?.id}号) 被狼人袭击`,
          type: "system",
        });

        if (witch.isHuman) {
          const hasAntidote = engine["witchHasAntidote"];
          const hasPoison = engine["witchHasPoison"];

          await requestHumanAction(event, engine, {
            action: "save",
            prompt: hasAntidote ? "你要使用解药救人吗？" : "你的解药已经用完了",
            context: `被袭击者：${victim?.name}(${victim?.id}号)\n解药：${
              hasAntidote ? "可用" : "已用"
            }\n毒药：${hasPoison ? "可用" : "已用"}`,
            options: hasAntidote
              ? [
                  { id: 0, name: "使用解药救人" },
                  { id: -1, name: "不使用解药" },
                ]
              : [],
          });

          const result = await waitForHumanResponse();

          if (result.response.includes("使用解药") && hasAntidote) {
            engine.witchSave();
            await pushLog(event, engine, {
              round: engine.state.round,
              phase: "night",
              playerId: witch.id,
              playerName: `${witch.name}（你）`,
              content: `【${witch.name}】使用了解药，救了 ${victim?.name}`,
              type: "action",
            });
          } else {
            await pushLog(event, engine, {
              round: engine.state.round,
              phase: "night",
              playerId: witch.id,
              playerName: `${witch.name}（你）`,
              content: `【${witch.name}】没有使用解药`,
              type: "action",
            });
          }

          // 毒药阶段
          if (hasPoison) {
            const poisonTargets = engine
              .getAlivePlayers()
              .filter((p) => p.id !== witch.id)
              .map((p) => ({ id: p.id, name: p.name }));

            await requestHumanAction(event, engine, {
              action: "poison",
              prompt: "你要使用毒药毒杀某人吗？（可以选择跳过）",
              context: "",
              options: [...poisonTargets, { id: -1, name: "不使用毒药" }],
            });

            const poisonResult = await waitForHumanResponse();

            if (poisonResult.targetId && poisonResult.targetId > 0) {
              engine.witchPoison(poisonResult.targetId);
              const poisoned = engine.state.players.find(
                (p) => p.id === poisonResult.targetId
              );
              await pushLog(event, engine, {
                round: engine.state.round,
                phase: "night",
                playerId: witch.id,
                playerName: `${witch.name}（你）`,
                content: `【${witch.name}】使用了毒药，毒杀了 ${poisoned?.name}`,
                type: "action",
              });
            } else {
              await pushLog(event, engine, {
                round: engine.state.round,
                phase: "night",
                playerId: witch.id,
                playerName: `${witch.name}（你）`,
                content: `【${witch.name}】没有使用毒药`,
                type: "action",
              });
            }
          }
        } else {
          const agent = getAgent(witch.id);
          const result = await agent.think(
            `你是女巫。今晚 ${victim?.name}(${
              victim?.id
            }号) 被狼人袭击。\n解药：${
              engine["witchHasAntidote"] ? "可用" : "已用"
            }\n毒药：${
              engine["witchHasPoison"] ? "可用" : "已用"
            }\n你要用什么药？`
          );

          if (result.content.includes("救") && engine["witchHasAntidote"]) {
            engine.witchSave();
            await pushLog(event, engine, {
              round: engine.state.round,
              phase: "night",
              playerId: witch.id,
              playerName: witch.name,
              content: `【${witch.name}】使用了解药，救了 ${victim?.name}`,
              type: "action",
            });
          } else {
            await pushLog(event, engine, {
              round: engine.state.round,
              phase: "night",
              playerId: witch.id,
              playerName: witch.name,
              content: `【${witch.name}】选择不使用解药`,
              type: "action",
            });
          }
        }
        await sleep(1500);
      }

      // ===== 天亮 =====
      await pushLog(event, engine, {
        round: engine.state.round,
        phase: "day",
        content: "☀️ 天亮了，请大家睁眼",
        type: "system",
      });
      await sleep(1000);

      // 公布死亡情况
      const killedIdNight = engine.state.killedTonight;
      if (killedIdNight) {
        const victim = engine.state.players.find((p) => p.id === killedIdNight);
        if (victim) {
          victim.alive = false;
          await pushLog(event, engine, {
            round: engine.state.round,
            phase: "day",
            playerId: victim.id,
            playerName: victim.name,
            role: victim.role,
            content: `💀 ${victim.name}(${victim.id}号) 昨晚遇害，身份是【${victim.role}】`,
            type: "death",
          });
        }
      } else {
        await pushLog(event, engine, {
          round: engine.state.round,
          phase: "day",
          content: "🌅 昨晚是平安夜，没有人死亡",
          type: "system",
        });
      }
      await sleep(1500);

      // 检查胜负
      const winner1 = engine.checkWinner();
      if (winner1) {
        await endGame(event, engine, winner1);
        break;
      }

      // ===== 白天讨论 =====
      await pushLog(event, engine, {
        round: engine.state.round,
        phase: "day",
        content: "💬 白天讨论开始，请各位依次发言",
        type: "system",
      });
      await sleep(800);

      const alivePlayers = engine.getAlivePlayers();
      for (const player of alivePlayers) {
        const deadInfo = killedIdNight
          ? `昨晚 ${
              engine.state.players.find((p) => p.id === killedIdNight)?.name
            } 死了`
          : "昨晚是平安夜";

        if (player.isHuman) {
          await requestHumanAction(event, engine, {
            action: "speak",
            prompt: "请发表你的看法，分析谁是狼人",
            context: `第${engine.state.round}轮白天讨论。${deadInfo}\n你的身份是：【${player.role}】`,
            options: [],
          });

          const result = await waitForHumanResponse();

          await pushLog(event, engine, {
            round: engine.state.round,
            phase: "day",
            playerId: player.id,
            playerName: `${player.name}（你）`,
            content: `【${player.name}】${result.response}`,
            type: "speech",
          });
        } else {
          const agent = getAgent(player.id);
          const others = alivePlayers
            .filter((p) => p.id !== player.id)
            .map((p) => `${p.id}号(${p.name})`)
            .join(", ");

          const result = await agent.think(
            `第${engine.state.round}轮白天讨论。${deadInfo}。\n在场玩家：${others}\n说说你的分析和怀疑。`
          );

          await pushLog(event, engine, {
            round: engine.state.round,
            phase: "day",
            playerId: player.id,
            playerName: player.name,
            content: `【${player.name}】${result.content}`,
            type: "speech",
          });
        }
        await sleep(1500);
      }

      // ===== 投票阶段 =====
      await pushLog(event, engine, {
        round: engine.state.round,
        phase: "vote",
        content: "🗳️ 投票时间！请投出你最怀疑的人",
        type: "system",
      });
      await sleep(800);

      const votes = new Map<number, number>();

      for (const player of alivePlayers) {
        const targets = alivePlayers
          .filter((p) => p.id !== player.id)
          .map((p) => ({ id: p.id, name: p.name }));

        if (player.isHuman) {
          await requestHumanAction(event, engine, {
            action: "vote",
            prompt: "你要投票给谁？",
            context: `你的身份是：【${player.role}】`,
            options: targets,
          });

          const result = await waitForHumanResponse();

          if (result.targetId) {
            votes.set(player.id, result.targetId);
          }

          await pushLog(event, engine, {
            round: engine.state.round,
            phase: "vote",
            playerId: player.id,
            playerName: `${player.name}（你）`,
            content: `🗳️ ${player.name}(${player.id}号) 投票给 ${result.targetId} 号`,
            type: "vote",
          });
        } else {
          const agent = getAgent(player.id);
          const targetsStr = targets
            .map((t) => `${t.id}号(${t.name})`)
            .join(", ");

          const result = await agent.think(
            `投票！可选目标：${targetsStr}。你要投谁？给个理由。`
          );

          const match = result.content.match(/(\d+)号/);
          const voteTarget = match ? parseInt(match[1]) : player.id;

          if (engine.state.players.find((p) => p.id === voteTarget)?.alive) {
            votes.set(player.id, voteTarget);
          }

          await pushLog(event, engine, {
            round: engine.state.round,
            phase: "vote",
            playerId: player.id,
            playerName: player.name,
            content: `🗳️ ${player.name}(${player.id}号) 投票给 ${voteTarget} 号`,
            type: "vote",
          });
        }
        await sleep(1200);
      }

      // 计票
      const eliminated = engine.tallyVotes(votes);

      // 票数统计
      const voteCounts = new Map<number, number>();
      for (const [, targetId] of votes.entries()) {
        voteCounts.set(targetId, (voteCounts.get(targetId) || 0) + 1);
      }

      let statsMsg = "📊 投票统计：";
      const sortedVotes = [...voteCounts.entries()].sort((a, b) => b[1] - a[1]);
      for (const [playerId, count] of sortedVotes) {
        const player = engine.state.players.find((p) => p.id === playerId);
        if (player) {
          statsMsg += `${player.name}(${playerId}号) ${count}票 `;
        }
      }

      await pushLog(event, engine, {
        round: engine.state.round,
        phase: "vote",
        content: statsMsg,
        type: "system",
      });
      await sleep(800);

      // 宣布被票出的人
      if (eliminated) {
        const outPlayer = engine.state.players.find(
          (p) => p.id === eliminated
        )!;

        if (outPlayer.isHuman) {
          await requestHumanAction(event, engine, {
            action: "speak",
            prompt: "你被票选出局了，请留下遗言",
            context: `你的身份是：【${outPlayer.role}】`,
            options: [],
          });
          const lastWords = await waitForHumanResponse();

          await pushLog(event, engine, {
            round: engine.state.round,
            phase: "vote",
            playerId: outPlayer.id,
            playerName: `${outPlayer.name}（你）`,
            content: `💬 遗言：${lastWords.response}`,
            type: "speech",
          });
        }

        await pushLog(event, engine, {
          round: engine.state.round,
          phase: "vote",
          playerId: outPlayer.id,
          playerName: outPlayer.name,
          role: outPlayer.role,
          content: `⚖️ ${outPlayer.name}(${outPlayer.id}号) 被票选出局，身份是【${outPlayer.role}】`,
          type: "death",
        });
      } else {
        await pushLog(event, engine, {
          round: engine.state.round,
          phase: "vote",
          content: "🤝 投票平票，本轮无人出局",
          type: "system",
        });
      }
      await sleep(1500);

      // 最终胜负检查
      const winner2 = engine.checkWinner();
      if (winner2) {
        await endGame(event, engine, winner2);
        break;
      }

      await pushState(event, engine);
    }

    // 达到最大轮数
    if (!engine.state.winner) {
      const aliveWolves = engine.getWolves().length;
      const aliveGood = engine
        .getAlivePlayers()
        .filter((p) => p.role !== "狼人").length;
      const winner = aliveWolves >= aliveGood ? "狼人阵营" : "好人阵营";
      await endGame(event, engine, winner);
    }
  }

  event.node.res.end();
});

// ===== 辅助函数 =====

async function endGame(event: any, engine: GameEngine, winner: string) {
  engine.state.winner = winner;
  engine.state.phase = "ended";

  await pushLog(event, engine, {
    round: engine.state.round,
    phase: "ended",
    content: `🏆 ${winner} 获胜！`,
    type: "system",
  });

  await pushLog(event, engine, {
    round: engine.state.round,
    phase: "ended",
    content: "📋 全体玩家身份揭晓：",
    type: "system",
  });

  for (const player of engine.state.players) {
    const status = player.alive ? "✅ 存活" : "💀 出局";
    await pushLog(event, engine, {
      round: engine.state.round,
      phase: "ended",
      playerId: player.id,
      playerName: player.name,
      role: player.role,
      content: `${player.id}号 ${player.name}：${player.role} ${status}`,
      type: "system",
    });
  }

  await pushState(event, engine);

  const data = JSON.stringify({ type: "stats", stats: engine.getStats() });
  event.node.res.write(`data: ${data}\n\n`);
}

async function pushLog(event: any, engine: GameEngine, log: any) {
  const fullLog = engine.addLog(log);
  const data = JSON.stringify({ type: "log", log: fullLog });
  event.node.res.write(`data: ${data}\n\n`);
}

async function pushState(event: any, engine: GameEngine) {
  const state = engine.toJSON();
  const data = JSON.stringify({ type: "state", state });
  event.node.res.write(`data: ${data}\n\n`);
}

async function requestHumanAction(event: any, engine: GameEngine, action: any) {
  engine.state.waitingForHuman = true;

  const stateData = JSON.stringify({ type: "state", state: engine.toJSON() });
  event.node.res.write(`data: ${stateData}\n\n`);

  await sleep(100);

  const actionData = JSON.stringify({ type: "human-action", action });
  event.node.res.write(`data: ${actionData}\n\n`);

  if (DEBUG)
    console.log("[Server] 请求人类操作:", action.action, action.prompt);
}

function waitForHumanResponse(
  timeout = 45000
): Promise<{ response: string; targetId?: number }> {
  return new Promise((resolve, reject) => {
    const key = `action_${Date.now()}_${Math.random()}`;

    humanActionQueue.set(key, {
      resolve: (result: any) => {
        humanActionQueue.delete(key);
        resolve(result);
      },
      reject: () => {
        humanActionQueue.delete(key);
        resolve({ response: "（超时未操作）", targetId: undefined });
      },
      timestamp: Date.now(),
    });

    setTimeout(() => {
      const entry = humanActionQueue.get(key);
      if (entry) {
        humanActionQueue.delete(key);
        resolve({ response: "（超时未操作）", targetId: undefined });
      }
    }, timeout);
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
