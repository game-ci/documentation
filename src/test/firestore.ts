import { initializeApp } from 'firebase/app';
import { getFirestore, queryEqual, type Query } from 'firebase/firestore';
import { expect } from 'vitest';
import config from '@site/src/core/config';

/** A real Firestore instance to build queries with; it never connects unless a query runs. */
export const firestore = getFirestore(initializeApp(config.firebase, 'unit-tests'));

/** Compares queries by what they select, since Firestore queries are opaque objects. */
export const expectSameQuery = (actual: unknown, expected: Query) =>
  expect(queryEqual(actual as Query, expected), 'the query differs from the one expected').toBe(
    true,
  );
