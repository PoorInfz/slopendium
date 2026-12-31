import { writeFile } from "node:fs/promises";
import { logoSvg } from "../src/lib/brand";
import { run } from "./client";

run(() => writeFile("src/app/icon.svg", `${logoSvg()}\n`));
