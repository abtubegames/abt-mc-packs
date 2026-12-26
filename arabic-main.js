// Abtube Arabic Chat - entry script.
//
// Bedrock draws chat and sign text one character per cell, with no Arabic
// shaping and no right-to-left ordering. This behaviour pack reshapes the text
// into contextual presentation forms and reverses it, then hands the result
// back to the game. Needs the Beta APIs experiment, because the chat event it
// uses (world.beforeEvents.chatSend) is still a beta API.

import { world, system } from "@minecraft/server";
import { fix, needsFix } from "./arabic.js";

const SIGN_SCAN_TICKS = 100;      // 5 seconds
const SIGN_RADIUS = 2;            // blocks around the player
const SIGN_Y = 2;                 // one block below to two above

// ---------------------------------------------------------------- chat
// The event's message is read-only, so the original message is cancelled and
// the reshaped one is sent instead, in the same "<name> text" shape as normal
// chat. Messages with no Arabic are left completely alone.
try {
  world.beforeEvents.chatSend.subscribe((event) => {
    try {
      const message = event.message;
      if (!message || message.startsWith("/")) return;    // never touch commands
      if (!needsFix(message)) return;

      const shaped = fix(message);
      event.cancel = true;

      const sender = event.sender;
      const name = sender && sender.name ? sender.name : "";
      system.run(() => {
        try {
          world.sendMessage(`<${name}> ${shaped}`);
        } catch (err) {
          // nothing useful to do if the broadcast itself fails
        }
      });
    } catch (err) {
      // a broken message must never break chat
    }
  });
} catch (err) {
  // chatSend missing: an old game build, or Beta APIs turned off
}

// ---------------------------------------------------------------- signs
// There is no event for "a player finished editing a sign", so signs are
// picked up by scanning the few blocks around each player. Each line is
// reshaped on its own so multi-line signs keep their line breaks, and a sign
// that already holds shaped text is left untouched (that also stops the scan
// from reshaping the same sign twice).
function fixSignLines(text) {
  return text.split("\n").map((line) => (needsFix(line) ? fix(line) : line)).join("\n");
}

function fixSignsNear(player) {
  const dimension = player.dimension;
  const origin = player.location;
  const bx = Math.floor(origin.x);
  const by = Math.floor(origin.y);
  const bz = Math.floor(origin.z);

  for (let dx = -SIGN_RADIUS; dx <= SIGN_RADIUS; dx++) {
    for (let dz = -SIGN_RADIUS; dz <= SIGN_RADIUS; dz++) {
      for (let dy = -1; dy <= SIGN_Y; dy++) {
        let block;
        try {
          block = dimension.getBlock({ x: bx + dx, y: by + dy, z: bz + dz });
        } catch (err) {
          continue;                       // unloaded chunk
        }
        if (!block || !block.typeId || !block.typeId.includes("sign")) continue;

        let sign;
        try {
          sign = block.getComponent("minecraft:sign");
        } catch (err) {
          continue;
        }
        if (!sign) continue;

        for (const side of [0, 1]) {
          let text;
          try {
            text = sign.getText(side);
          } catch (err) {
            continue;
          }
          if (!text || !needsFix(text)) continue;
          const fixed = fixSignLines(text);
          if (fixed === text) continue;
          try {
            sign.setText(fixed, side);
          } catch (err) {
            // waxed sign, or too long: leave it as it is
          }
        }
      }
    }
  }
}

try {
  system.runInterval(() => {
    let players = [];
    try {
      players = world.getAllPlayers();
    } catch (err) {
      return;
    }
    for (const player of players) {
      try {
        fixSignsNear(player);
      } catch (err) {
        // keep the other players going
      }
    }
  }, SIGN_SCAN_TICKS);
} catch (err) {
  // scheduling unavailable
}
