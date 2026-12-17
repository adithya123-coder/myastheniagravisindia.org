export type Doc = Record<string, any>
export type Where = Record<string, any>

const valueAt = (record: Doc, field: string) => {
  if (field === 'customer') return record.customerUid ?? record.customer
  if (field === 'selectedPackage') return record.selectedPackageId ?? record.selectedPackage
  if (field === 'registration') return record.registrationId ?? record.registration
  return record[field]
}

function comparable(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString()
  return value
}

export function matches(record: Doc, where: Where = {}): boolean {
  return Object.entries(where).every(([field, condition]) => {
    if (field === 'and') return Array.isArray(condition) && condition.every((part) => matches(record, part))
    if (field === 'or') return Array.isArray(condition) && condition.some((part) => matches(record, part))

    const actual = comparable(valueAt(record, field))
    if (!condition || typeof condition !== 'object' || Array.isArray(condition)) return actual === condition

    return Object.entries(condition as Doc).every(([operator, expected]) => {
      const right = comparable(expected)
      switch (operator) {
        case 'equals': return actual === right
        case 'not_equals': return actual !== right
        case 'in': return Array.isArray(right) && right.includes(actual)
        case 'exists': return (actual !== undefined && actual !== null) === expected
        case 'contains': return String(actual ?? '').toLocaleLowerCase().includes(String(expected ?? '').toLocaleLowerCase())
        case 'greater_than_equal': return actual != null && String(actual) >= String(right)
        case 'less_than_equal': return actual != null && String(actual) <= String(right)
        default: throw new Error(`Unsupported filter operator: ${operator}`)
      }
    })
  })
}
