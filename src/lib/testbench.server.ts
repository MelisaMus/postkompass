import { testbenchConfig } from "@/config/testbench";
export function testModeEnabled(): boolean { return process.env[testbenchConfig.envFlag] === "true"; }
