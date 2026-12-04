// Entry point: starts the Ink app.
// exitOnCtrlC is off because App decides what Ctrl+C does
// (interrupt the turn if one is running, otherwise quit).

import { render } from "ink";
import { App } from "./ui/App";

render(<App />, { exitOnCtrlC: false });
