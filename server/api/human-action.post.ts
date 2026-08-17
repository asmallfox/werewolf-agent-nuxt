import { humanActionQueue } from "../utils/human-action-queue";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { response, targetId } = body;

  let resolved = false;
  for (const [key, value] of humanActionQueue.entries()) {
    value.resolve({ response, targetId: targetId || null });
    humanActionQueue.delete(key);
    resolved = true;
    break;
  }

  return { success: true, resolved };
});
