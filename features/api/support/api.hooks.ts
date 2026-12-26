import { Before, BeforeAll } from '@cucumber/cucumber';
import { ParaBankRestClient } from '../../../src/api/client';
import { SpecConformance } from '../../../src/api/spec-conformance';
import { Actor } from '../../../src/screenplay/core';
import { CallParaBankRest, CallParaBankSoap } from '../../../src/screenplay/abilities';
import { BASE_URL, PBWorld } from '../../support/world';

// API-lane-only hooks (R-08): keeps live OpenAPI fetch and Tess's REST/SOAP actor out of
// the UI lane while preserving shared readiness seeding and reset brackets in features/support/hooks.ts.
BeforeAll({ timeout: 150_000 }, async function () {
  // FR-B1: the spec is fetched live, once per API run (after features/support/hooks.ts BeforeAll seeds).
  PBWorld.spec = await SpecConformance.fromLiveSpec(BASE_URL);
});

Before(async function (this: PBWorld) {
  this.actor = new Actor('Tess').whoCan(
    new CallParaBankRest(new ParaBankRestClient(BASE_URL)),
    new CallParaBankSoap(BASE_URL)
  );
});
