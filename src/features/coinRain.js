const Logger = require("../logger");
const logger = new Logger("CoinRain");

class CoinRainFeature {
  constructor(client) {
    this.client = client;
  }

  async handleMessage(message) {
    try {
      if (!message.inGuild()) return;

      if (message.author.id !== "555955826880413696") return;
      const amount = /\d+(?:,\d{3})*(?:\.\d+)?(?:e[+-]?\d+)?/i.source;
      const rewardPattern = new RegExp(
        "Coins\\s+per\\s+player\\s*:\\s*(" + amount +
        ")(?:\\s*[~–—-]\\s*(" + amount + "))?", "i"
      );
      let maxReward;

      for (const embed of message.embeds ?? []) {
        const text = [
          embed.title,
          embed.description,
          ...(embed.fields ?? []).flatMap(({ name, value }) => [name, value]),
        ].filter(Boolean).join("\n").replace(/[*_`]/g, "");

        if (!/\bIT['’]?S\s+RAINING\s+COINS\b/i.test(text)) continue;
        const reward = text.match(rewardPattern);
        if (!reward) continue;
        maxReward = reward[2] ?? reward[1];
        break;
      }

      if (!maxReward) return;
      const [mantissa, exponent = "0"] = maxReward.replace(/,/g, "").toLowerCase().split("e");
      const [whole, fraction = ""] = mantissa.split(".");
      const digits = (whole + fraction).replace(/^0+/, "");
      const places = BigInt(exponent) - BigInt(fraction.length);

      // At least 13 integer digits means at least 1 trillion coins.
      if (!digits || BigInt(digits.length) + places < 13n) return;

      const roleId = "1470272824500555980";
      const formatted = /e/i.test(maxReward)
        ? maxReward
        : BigInt(whole).toLocaleString("en-US");

      // ✅ Send role mention message (deletes after 60s)
      const sent = await message.channel.send({
        content: `<@&${roleId}> You want those **${formatted}** coins. Type **CATCH** !`,
        allowedMentions: { parse: ["roles"] },
      });

      setTimeout(() => {
        // Delete the role mention message
        sent.delete().catch(() => {});

      }, 60000);
    } catch (err) {
      logger.error("CoinRain error:", err);
    }
  }
}

module.exports = CoinRainFeature;
