import { spawn } from "child_process";
import { stdout } from "process";
import { createInterface } from "readline";

const YELLOW = "\x1b[33m";
const RESET = "\x1b[0m";

// captures everything up through the timestamp (with its trailing space) as group 1,
// and the filename (whatever spacing it naturally has) as group 2
const lineRegex = /^(.*\d{2}:\d{2} )(.*)$/;

function listDir(): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const ll = spawn("ls", ["-lh"]);
    const lines: string[] = [];

    const rl = createInterface({ input: ll.stdout });
    rl.on("line", (line) => lines.push(line));

    ll.on("error", (error) => reject(error));

    ll.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`ls exited with code ${code}`));
        return;
      }
      resolve(lines);
    });
  });
}

async function main() {
  try {
    const lines = await listDir();

    if (lines.length > 1) {
      const [totalSize, ...entries] = lines;
      stdout.write(totalSize + "\n");

      entries.forEach((entry) => {
        const isDir = entry[0] === "d";
        const match = entry.match(lineRegex);

        if (!match) {
          stdout.write(entry + "\n");
          return;
        }

        const [, entryMetadata, entryName] = match;

        if (isDir) {
          stdout.write(`${entryMetadata}${YELLOW}${entryName}${RESET}\n`);
        } else {
          stdout.write(`${entryMetadata}${entryName}\n`);
        }
      });
    }
  } catch (error) {
    stdout.write(error instanceof Error ? error.message : String(error));
  }
}

main();
