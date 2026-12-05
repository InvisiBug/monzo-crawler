import { Orchestrator } from "./orchestrator/index";
import { config } from "./config";

const orchestrator = new Orchestrator(config.crawlURL, config);

const debugLogs = true;

const main = () => {
  if (debugLogs) console.log("\n\n\n\n\n\n\n***********************");
  if (debugLogs) console.log("");
  if (debugLogs) console.log(" 🏰 Welcome Crawlers 🏰");
  if (debugLogs) console.log("");
  if (debugLogs) console.log("***********************");

  void orchestrator.run();
};

main();
