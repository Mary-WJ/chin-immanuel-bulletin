const nzDate = new Intl.DateTimeFormat('en-NZ', {
  timeZone: 'Pacific/Auckland', year: 'numeric', month: '2-digit', day: '2-digit',
})

export function getTodayNZ(now = new Date()) {
  const parts = Object.fromEntries(
    nzDate.formatToParts(now).map(({type, value}) => [type, value]),
  )
  return parts.year + '-' + parts.month + '-' + parts.day
}

export function upcomingServices(documents, today) {
  return documents.filter(doc => doc && doc.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) ||
      (a.serviceTime || '').localeCompare(b.serviceTime || '') ||
      (a._id || '').localeCompare(b._id || ''))
}

export function serviceKey(doc) {
  // Older saved copies only contained one bulletin per date, without a Sanity ID.
  return doc._id || doc.date
}

export function chooseService(services, selectedKey, today) {
  return services.find(doc => serviceKey(doc) === selectedKey) ??
    services.find(doc => doc.date >= today) ?? services.at(-1) ?? null
}

export function serviceName(doc, services) {
  const givenName = doc.serviceName?.trim()
  const holidayNames = {
    '12-24': 'Christmas Eve', '12-25': 'Christmas Day',
    '12-31': 'New Year’s Eve', '01-01': 'New Year’s Day',
  }
  const isSunday = new Date(doc.date + 'T00:00:00Z').getUTCDay() === 0
  const name = givenName || holidayNames[doc.date.slice(5)] ||
    (isSunday ? 'Sunday Service' : 'Church Service')
  const sameDay = services.filter(other => other.date === doc.date)
  if (!givenName && sameDay.length > 1) return name + ' · ' + (sameDay.indexOf(doc) + 1)
  return name
}

export function serviceTimeLabel(value) {
  if (typeof value !== 'string' || !value.trim()) return ''
  const time = value.trim()
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(time)
  if (!match) return time
  const hour = Number(match[1])
  return (hour % 12 || 12) + ':' + match[2] + (hour < 12 ? ' AM' : ' PM')
}