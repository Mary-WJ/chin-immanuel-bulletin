import {renderSection} from '../renderers/sectionRenderers.js'
import {escapeHtml} from '../utils/escapeHtml.js'
import {serviceName, serviceTimeLabel} from '../utils/serviceWeeks.js'

const dateFormat = new Intl.DateTimeFormat('en-NZ', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
})

function dateText(doc) {
  return dateFormat.format(new Date(doc.date + 'T00:00:00Z'))
}

function programme(doc, index) {
  const sections = doc.sections ?? []
  const section = sections[index]
  if (!section) return '<p class="empty-message">This bulletin has no sections.</p>'
  const title = escapeHtml(section.title)
  return `
    <section class="bulletin-section">
      <div class="section-heading"><h2>${title}</h2></div>
      <div class="section-content">${renderSection(section)}</div>
    </section>
    <div class="service-navigation">
      <button type="button" id="previous-section" class="service-nav-button service-back"
        ${index === 0 ? 'disabled' : ''}>‹ Back</button>
      <div class="service-progress"><strong>${index + 1} of ${sections.length}</strong><span>${title}</span></div>
      <button type="button" id="next-section" class="service-nav-button service-next"
        ${index === sections.length - 1 ? 'disabled' : ''}>Next ›</button>
    </div>`
}

export function renderService(container, {
  services, bulletin, currentSectionIndex, bulletinsSource,
  onSelectService, onPreviousSection, onNextSection,
}) {
  if (!bulletin) {
    const message = bulletinsSource === 'live'
      ? 'No upcoming services have a published bulletin yet.'
      : 'No upcoming bulletin is saved on this device. Connect to the internet and reload.'
    container.innerHTML = `<div class="service-page"><h1>Service</h1><p class="empty-message">${message}</p></div>`
    return
  }

  const canChoose = services.length > 1
  const details = [serviceTimeLabel(bulletin.serviceTime), bulletin.location]
    .filter(Boolean).map(value => escapeHtml(value)).join(' · ')

  container.innerHTML = `
    <div class="service-page service-by-date">
      <header class="date-heading">
        <div>
          <h1>${escapeHtml(serviceName(bulletin, services))}</h1>
          <p>${dateText(bulletin)}</p>

          ${details ? `<p class="date-meta">${details}</p>` : ''}
        </div>
        ${canChoose ? '<button type="button" id="change-service" aria-expanded="false" aria-controls="service-choices">Change ▾</button>' : ''}
      </header>
      ${canChoose ? `
        <section id="service-choices" aria-label="Upcoming services" hidden>

          <h2>Upcoming services</h2>
          ${services.map((doc, index) => {
            const label = [dateText(doc), serviceTimeLabel(doc.serviceTime)]
              .filter(Boolean).join(' · ')
            return `<button type="button" class="date-option" data-index="${index}" aria-pressed="${doc === bulletin}">
              <span>
                <strong>${escapeHtml(serviceName(doc, services))}</strong>
                <small>${escapeHtml(label)}</small>
              </span>

              ${doc === bulletin ? '<b aria-hidden="true">✓</b>' : ''}
            </button>`
          }).join('')}
        </section>` : ''}
      <div id="service-programme">${programme(bulletin, currentSectionIndex)}</div>
    </div>`

  const toggle = container.querySelector('#change-service')
  const choices = container.querySelector('#service-choices')
  const reading = container.querySelector('#service-programme')

  function setOpen(open) {
    choices.hidden = !open
    reading.hidden = open
    toggle.textContent = open ? 'Close ▴' : 'Change ▾'
    toggle.setAttribute('aria-expanded', String(open))
  }

  toggle?.addEventListener('click', () => setOpen(choices.hidden))
  choices?.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      setOpen(false)
      toggle.focus()
    }
  })
  choices?.querySelectorAll('[data-index]').forEach(button => {
    button.addEventListener('click', () => onSelectService(services[Number(button.dataset.index)]))
  })
  container.querySelector('#previous-section')?.addEventListener('click', onPreviousSection)
  container.querySelector('#next-section')?.addEventListener('click', onNextSection)
}