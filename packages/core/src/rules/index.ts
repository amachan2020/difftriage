import type { Rule } from "../types.js";
import { largePrRule } from "./largePr.js";
import { noTestsChangedRule } from "./noTestsChanged.js";
import { dependencyAddedRule } from "./dependencyAdded.js";
import { riskyDependencySpecRule } from "./riskyDependencySpec.js";
import { lockfileMissingRule } from "./lockfileMissing.js";
import { secretCandidateRule } from "./secretCandidate.js";
import { sensitiveFileChangedRule } from "./sensitiveFileChanged.js";
import { generatedCodeMarkerRule } from "./generatedCodeMarker.js";
import { missingPrDescriptionRule } from "./missingPrDescription.js";
import { ciOrSecurityConfigChangedRule } from "./ciOrSecurityConfigChanged.js";

/**
 * All built-in rules in a stable evaluation order. Order here determines the
 * order findings appear in reports (before severity sorting).
 */
export const allRules: Rule[] = [
  largePrRule,
  noTestsChangedRule,
  dependencyAddedRule,
  riskyDependencySpecRule,
  lockfileMissingRule,
  secretCandidateRule,
  sensitiveFileChangedRule,
  generatedCodeMarkerRule,
  missingPrDescriptionRule,
  ciOrSecurityConfigChangedRule
];

export {
  largePrRule,
  noTestsChangedRule,
  dependencyAddedRule,
  riskyDependencySpecRule,
  lockfileMissingRule,
  secretCandidateRule,
  sensitiveFileChangedRule,
  generatedCodeMarkerRule,
  missingPrDescriptionRule,
  ciOrSecurityConfigChangedRule
};
