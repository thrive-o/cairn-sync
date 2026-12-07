import { freshImport, showPage } from "./dom";
import { fakeTauri, settle } from "./fakeTauri";

export interface PageUnderTest {
  html: URL;
  module: URL;
}

export async function openPage(
  page: PageUnderTest,
  backendResponses: Record<string, unknown>,
  prepareDocument: () => void = () => undefined,
): Promise<void> {
  fakeTauri.reset();
  showPage(page.html);
  prepareDocument();
  for (const [command, response] of Object.entries(backendResponses)) {
    fakeTauri.respondTo(command, response);
  }
  await freshImport(page.module);
  await settle();
}
