import { getExplanation, getPages, getTheory } from "./extract.ts";
import {
  createFilterMap,
  filterByHash,
  saveAll,
  saveFilterMap,
} from "./save.ts";

async function start() {
  const filterMap = await createFilterMap();
  const pages = await getPages();

  const explanations = await Promise.all(
    pages.explanations.map(getExplanation)
  );
  const filteredExplanations = filterByHash(filterMap, explanations);

  const theory = await Promise.all(pages.theory.map(getTheory));
  const filteredTheory = filterByHash(filterMap, theory.flat());

  await saveAll(filteredExplanations, "explanations");
  await saveAll(filteredTheory, "theory");

  await saveFilterMap(filterMap);
}
await start();
