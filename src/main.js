import './style.css'
import './views/servicePicker.css'
import './pwa.js'

import {loadWithSavedCopy} from './utils/offlineCache.js'
import {chooseService, getTodayNZ, serviceKey, upcomingServices} from './utils/serviceWeeks.js'
import {getUpcomingBulletins, getChurchSettings, getUpcomingEvents} from './sanity.js'
import {renderBottomNav, bindBottomNav} from './components/bottomNav.js'
import {renderHome} from './views/home.js'
import {renderService} from './views/service.js'
import {renderEvents} from './views/events.js'
import {renderContact} from './views/contact.js'

const app = document.querySelector('#app')
const state = {
  currentTab: 'home',
  bulletinDocuments: [],
  bulletinsSource: 'missing',
  selectedServiceKey: null,
  currentSectionIndex: 0,
  churchSettings: null,
  events: [],
  eventsError: false,
  contentNotice: '',
}

async function startApp() {
  app.innerHTML = '<p class="content-notice" role="status">Loading church content…</p>'
  const [bulletinsResult, settingsResult, eventsResult] = await Promise.all([
    loadWithSavedCopy('bulletins', getUpcomingBulletins, data =>
      Array.isArray(data) && data.every(item =>
        item === null || (typeof item === 'object' && typeof item.date === 'string'))),
    loadWithSavedCopy('settings', getChurchSettings, data =>
      data === null || (typeof data === 'object' && !Array.isArray(data))),
    loadWithSavedCopy('events', getUpcomingEvents, data =>
      Array.isArray(data) && data.every(item => item && typeof item.date === 'string')),
  ])

  state.bulletinDocuments = (bulletinsResult.data ?? []).filter(Boolean)
  state.bulletinsSource = bulletinsResult.source
  state.churchSettings = settingsResult.data
  state.events = eventsResult.data ?? []
  state.eventsError = eventsResult.source === 'missing'

  const results = [bulletinsResult, settingsResult, eventsResult]
  const messages = []
  if (results.some(result => result.source === 'saved')) {
    messages.push('Showing saved content. It may not include the latest changes.')
  }
  if (results.some(result => result.source === 'missing')) {
    messages.push('Some content is unavailable. Connect to the internet and reload to download it.')
  }
  if (results.some(result => result.storageFailed)) {
    messages.push('Content loaded, but could not be saved on this device for offline use.')
  }
  state.contentNotice = messages.join(' ')
  renderApp()
}

function renderApp() {
  const today = getTodayNZ()
  app.innerHTML = `
    <div class="app-shell">
      <main id="page-content" class="page-content"></main>
      ${renderBottomNav(state.currentTab)}
    </div>`
  bindBottomNav(tab => {
    state.currentTab = tab
    renderApp()
  })
  const container = app.querySelector('#page-content')
  switch (state.currentTab) {
    case 'home': {
      renderHome(container, state.bulletinDocuments, state.churchSettings, () => {
        state.currentTab = 'service'
        state.selectedServiceKey = null
        state.currentSectionIndex = 0
        renderApp()
        window.scrollTo(0, 0)
      })
      break
    }
    case 'service': {
      const services = upcomingServices(state.bulletinDocuments, today)
      const bulletin = chooseService(services, state.selectedServiceKey, today)
      const key = bulletin ? serviceKey(bulletin) : null
      if (state.selectedServiceKey !== key) state.currentSectionIndex = 0
      state.selectedServiceKey = key
      const sectionCount = bulletin?.sections?.length ?? 0
      state.currentSectionIndex = Math.min(state.currentSectionIndex, Math.max(0, sectionCount - 1))
      renderService(container, {
        services, bulletin,
        bulletinsSource: state.bulletinsSource,
        currentSectionIndex: state.currentSectionIndex,
        onSelectService(doc) {
          state.selectedServiceKey = serviceKey(doc)
          state.currentSectionIndex = 0
          renderApp()
          app.querySelector('#change-service')?.focus({preventScroll: true})
          window.scrollTo(0, 0)
        },
        onPreviousSection: () => changeSection(-1, sectionCount),
        onNextSection: () => changeSection(1, sectionCount),
      })
      break
    }
    case 'events':
      renderEvents(container, state.events.filter(event => event.date >= today), state.eventsError)
      break
    case 'contact':
      renderContact(container, state.churchSettings)
      break
  }

  if (state.contentNotice) {
    const notice = document.createElement('p')
    notice.className = 'content-notice'
    notice.setAttribute('role', 'status')
    notice.textContent = state.contentNotice
    const reloadButton = document.createElement('button')
    reloadButton.type = 'button'
    reloadButton.textContent = 'Reload'
    reloadButton.addEventListener('click', () => window.location.reload())
    notice.append(' ', reloadButton)
    container.prepend(notice)
  }
}

function changeSection(offset, count) {
  const next = state.currentSectionIndex + offset
  if (next < 0 || next >= count) return
  state.currentSectionIndex = next
  renderApp()
  window.scrollTo(0, 0)
}

startApp()


