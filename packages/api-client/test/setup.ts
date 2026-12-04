import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "./server";

beforeAll(() => server.start({ quiet: true, onUnhandledFrame: "error" }));
afterEach(async () => {
  server.resetHandlers();
  await cookieStore.delete("XSRF-TOKEN");
});
afterAll(() => server.stop());
