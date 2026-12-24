import type { TaxYearRules } from '../types.ts'
import { rules2023 } from './2023.ts'
import { rules2024 } from './2024.ts'
import { rules2025 } from './2025.ts'
import { rules2026 } from './2026.ts'

export const RULES: readonly TaxYearRules[] = [rules2023, rules2024, rules2025, rules2026]

// Undefined for a year without rules: never borrow those of another year.
export const rulesFor = (taxYear: number) => RULES.find((rules) => rules.taxYear === taxYear)
