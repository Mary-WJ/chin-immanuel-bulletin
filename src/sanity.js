import {createClient} from '@sanity/client'
import {getTodayNZ} from './utils/serviceWeeks.js'

export const client = createClient({
  projectId: 'pb4w96ze',
  dataset: 'production',
  apiVersion: '2026-10-06',
  useCdn: false,
})

export async function getUpcomingBulletins() {
  const today = getTodayNZ()
  const query = `
    *[
      _type == "bulletin" &&
      defined(date) &&
      date >= $today
    ] | order(date asc, _updatedAt desc, _id asc) {
      _id, date,
      "serviceName": coalesce(serviceName, title),
      "serviceTime": coalesce(serviceTime, startTime),
      location,
      sections[]{
        title,
        type,
        items[]{label, value},
        note,
        numberedItems
      }
    }
  `
  return client.fetch(query, {today}, {perspective: 'published'})
}

export async function getChurchSettings() {
  const query = `
    *[_type == "churchSettings" && _id == "churchSettings"][0] {
      quoteYear, quoteText, quoteReference, address, phone, email, facebookUrl
    }
  `
  return client.fetch(query)
}

export async function getUpcomingEvents() {
  const today = getTodayNZ()
  const query = `
    *[_type == "event" && defined(date) && date >= $today]
    | order(date asc, startTime asc, title asc) {
      _id, title, date, startTime, location, description
    }
  `
  return client.fetch(query, {today}, {perspective: 'published'})
}


