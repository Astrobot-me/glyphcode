#!/usr/bin/env node


// Entry point: starts the Ink app.
//
// alternateScreen: runs full-screen (like vim) and gives the terminal back
//   exactly as it was when you quit.
// exitOnCtrlC: off, because App decides what Ctrl+C does
//   (interrupt the turn if one is running, otherwise quit).

import { runCli } from "./commands";

runCli(process.argv);
