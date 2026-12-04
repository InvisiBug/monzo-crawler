import { Coordinator } from "./coordinator";
import { config } from "./config";

const coordinator = new Coordinator(config.crawlURL, config);

const debugLogs = true;

const main = () => {
  if (debugLogs) console.log("***********************");
  if (debugLogs) console.log("");
  if (debugLogs) console.log(" 🏰 Welcome Crawlers 🏰");
  if (debugLogs) console.log("");
  if (debugLogs) console.log("***********************");

  coordinator.run();
};

main();
