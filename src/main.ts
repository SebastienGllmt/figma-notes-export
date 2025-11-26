import { getExplanation, getPages, getTheory } from "./extract.ts";
import {
  createFilterMap,
  filterByHash,
  saveAll,
  saveFilterMap,
} from "./save.ts";

function sleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}
async function start() {
  const filterMap = await createFilterMap();
  const pages = await getPages();

  for (const page of pages.theory) {
    const theoryEntries = await getTheory(page);
    const filteredTheory = filterByHash(filterMap, theoryEntries);
    console.log(`Saving ${filteredTheory.length} theory for ${page.name}`);
    await saveAll(filteredTheory, "theory");
    await sleep(5 * 1000); // avoid API limit
  }
  for (const page of pages.theory) {
    const explanation = await getExplanation(page);
    const filteredExplanations = filterByHash(filterMap, [explanation]);
    console.log(
      `Saving ${filteredExplanations.length} explanations for ${explanation.name}`
    );
    await saveAll(filteredExplanations, "explanations");
    await sleep(5 * 1000); // avoid API limit
  }

  await saveFilterMap(filterMap);
}
await start();
