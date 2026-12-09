import config from '@site/src/core/config';

// The Firebase 8 SDK cannot count on the server, so counts go through the Firestore REST API. Reads
// are public, the same as for the SDK; the key is the site's public web config key.
const endpoint = `https://firestore.googleapis.com/v1/projects/${config.firebase.projectId}/databases/(default)/documents:runAggregationQuery?key=${config.firebase.apiKey}`;

const equals = (fieldPath: string, stringValue: string) => ({
  fieldFilter: { field: { fieldPath }, op: 'EQUAL', value: { stringValue } },
});

type AggregationResponse = {
  result?: { aggregateFields?: Record<string, { integerValue?: string }> };
  error?: { message?: string };
}[];

/** How many builds of a repo version are published, counted by Firestore without downloading them. */
export const countPublishedBuilds = async (repoVersion: string): Promise<number> => {
  const response = await fetch(endpoint, {
    method: 'POST',
    body: JSON.stringify({
      structuredAggregationQuery: {
        structuredQuery: {
          from: [{ collectionId: 'ciBuilds' }],
          where: {
            compositeFilter: {
              op: 'AND',
              filters: [
                equals('buildInfo.repoVersion', repoVersion),
                equals('status', 'published'),
              ],
            },
          },
        },
        aggregations: [{ alias: 'published', count: {} }],
      },
    }),
  });
  const body = (await response.json()) as AggregationResponse;
  const count = body[0]?.result?.aggregateFields?.published?.integerValue;
  if (!response.ok || count === undefined) {
    throw new Error(
      `Firestore count failed (${response.status}): ${body[0]?.error?.message ?? 'no count'}`,
    );
  }
  return Number(count);
};
