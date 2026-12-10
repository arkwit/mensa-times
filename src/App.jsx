import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import fallbackImage from './assets/mensa-fallback.png'
import './App.css'

const API_BASE_URL = 'https://api.studentenwerk-dresden.de/openmensa/v2'
const THEME_STORAGE_KEY = 'mensa-theme'
const FAVORITE_CANTEENS_STORAGE_KEY = 'mensa-favorite-canteens'
const CANTEEN_LOGO_SLUG_OVERRIDES = new Map([
  ['mensa-siedepunkt', 'siedepunkt'],
  ['mensa-tellerrandt', 'tellerrandt'],
  ['u-boot', 'mensa-u-boot'],
  ['mensa-stimm-gabel', 'stimm-gabel'],
])

const themeOptions = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
]

const priceCategoryOptions = [
  { value: 'Studierende', label: 'Students', priceLabel: 'students' },
  { value: 'Bedienstete', label: 'Employees', priceLabel: 'employees' },
]

const priceFormatter = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
})

function getLocalDate() {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

async function fetchList(url, signal) {
  const response = await fetch(url, { signal })
  if (!response.ok) {
    throw new Error(`The meal service returned an error (${response.status}).`)
  }

  const result = await response.json()
  if (!Array.isArray(result)) {
    throw new Error('The meal service returned an unexpected response.')
  }

  return result
}

function getCanteenLogo(canteen) {
  const slug = canteen.url?.match(
    /\/details-([a-z0-9-]+)\.html(?:[?#].*)?$/i,
  )?.[1]
  const logoSlug = slug
    ? CANTEEN_LOGO_SLUG_OVERRIDES.get(slug) ?? slug
    : null
  return logoSlug
    ? `https://static.studentenwerk-dresden.de/mensen/logos/${logoSlug}.png`
    : fallbackImage
}

function QueryMessage({ children, onRetry, busy = false }) {
  return (
    <div className="message-panel" role={busy ? 'status' : 'alert'}>
      <p>{children}</p>
      {onRetry && (
        <button className="text-button" type="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}

function DateBar({ dates, selectedDate, onSelect }) {
  const today = getLocalDate()
  const barRef = useRef(null)
  const dragRef = useRef(null)
  const didDragRef = useRef(false)

  useLayoutEffect(() => {
    const bar = barRef.current
    const selectedButton = bar?.querySelector('.date-option.is-selected')
    if (!bar || !selectedButton) return

    const barBounds = bar.getBoundingClientRect()
    const selectedBounds = selectedButton.getBoundingClientRect()
    const targetScroll = bar.scrollLeft
      + selectedBounds.left
      - barBounds.left
      - (bar.clientWidth - selectedBounds.width) / 2
    const maxScroll = bar.scrollWidth - bar.clientWidth

    bar.scrollLeft = Math.max(0, Math.min(targetScroll, maxScroll))
  }, [dates.length, selectedDate])

  useEffect(() => {
    const bar = barRef.current
    if (!bar) return undefined

    const handleWheel = (event) => {
      const maxScroll = bar.scrollWidth - bar.clientWidth
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ? event.deltaX
        : event.deltaY
      const scale = event.deltaMode === 1
        ? 16
        : event.deltaMode === 2
          ? bar.clientWidth
          : 1

      if (
        maxScroll <= 0
        || delta === 0
        || (delta < 0 && bar.scrollLeft <= 0)
        || (delta > 0 && bar.scrollLeft >= maxScroll)
      ) {
        return
      }

      event.preventDefault()
      bar.scrollLeft += delta * scale
    }

    bar.addEventListener('wheel', handleWheel, { passive: false })
    return () => bar.removeEventListener('wheel', handleWheel)
  }, [])

  const handlePointerDown = (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return

    didDragRef.current = false
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScroll: event.currentTarget.scrollLeft,
      dragging: false,
    }
  }

  const handlePointerMove = (event) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    const distance = event.clientX - drag.startX
    if (!drag.dragging && Math.abs(distance) > 4) {
      drag.dragging = true
      didDragRef.current = true
      event.currentTarget.classList.add('is-dragging')
      event.currentTarget.setPointerCapture(event.pointerId)
    }

    if (drag.dragging) {
      event.currentTarget.scrollLeft = drag.startScroll - distance
    }
  }

  const finishPointerDrag = (event) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    event.currentTarget.classList.remove('is-dragging')
    dragRef.current = null
  }

  return (
    <nav
      aria-label="Choose a menu date"
      className="date-bar"
      onClickCapture={(event) => {
        if (didDragRef.current) {
          event.preventDefault()
          event.stopPropagation()
          didDragRef.current = false
        }
      }}
      onPointerCancel={finishPointerDrag}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointerDrag}
      ref={barRef}
    >
      {dates.map((day) => {
        const date = new Date(`${day.date}T12:00:00`)
        const active = day.date === selectedDate
        const formattedDate = [
          String(date.getDate()).padStart(2, '0'),
          String(date.getMonth() + 1).padStart(2, '0'),
        ].join('.')
        const weekday = active && day.date === today
          ? 'Today'
          : new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date)

        return (
          <button
            aria-pressed={active}
            className={`date-option${active ? ' is-selected' : ''}`}
            key={day.date}
            onClick={() => onSelect(day.date)}
            type="button"
          >
            <span className="date-label">{formattedDate} ({weekday})</span>
            {day.closed && <span className="date-closed">Closed</span>}
          </button>
        )
      })}
    </nav>
  )
}

function MealCard({ meal, priceCategory }) {
  const image = meal.image?.startsWith('//')
    ? `https:${meal.image}`
    : meal.image
  const priceOption = priceCategoryOptions.find(
    (option) => option.value === priceCategory,
  )
  const price = meal.prices?.[priceCategory]

  return (
    <article className={`meal-card${meal.soldout ? ' is-sold-out' : ''}`}>
      <img
        alt=""
        className="meal-image"
        loading="lazy"
        onError={(event) => {
          event.currentTarget.onerror = null
          event.currentTarget.src = fallbackImage
        }}
        src={image || fallbackImage}
      />
      <div className="meal-details">
        <div className="meal-heading">
          <div>
            {meal.category && <p className="meal-category">{meal.category}</p>}
            <h2>{meal.name}</h2>
          </div>
          {meal.soldout && <span className="sold-out-label">Sold out</span>}
        </div>
        {meal.notes?.length > 0 && (
          <ul className="meal-notes" aria-label="Meal information">
            {meal.notes
              .filter((note) => /vegan|vegetarian/i.test(note))
              .slice(0, 2)
              .map((note) => <li key={note}>{note}</li>)}
          </ul>
        )}
        {price != null && (
          <p className="meal-price">
            {priceFormatter.format(price)}
            <span> {priceOption.priceLabel}</span>
          </p>
        )}
      </div>
    </article>
  )
}

function CanteenOption({
  canteen,
  isFavorite,
  isSelected,
  onSelect,
  onToggleFavorite,
}) {
  return (
    <div className={`canteen-option${isSelected ? ' is-selected' : ''}`}>
      <button
        aria-pressed={isSelected}
        className="canteen-option-select"
        onClick={onSelect}
        type="button"
      >
        <img
          alt=""
          className="canteen-option-image"
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null
            event.currentTarget.src = fallbackImage
          }}
          src={getCanteenLogo(canteen)}
        />
        <span className="canteen-option-copy">
          <span className="canteen-option-name">{canteen.name}</span>
          <span className="canteen-option-city">{canteen.city}</span>
        </span>
        {isSelected && <span aria-hidden="true" className="canteen-option-check">✓</span>}
      </button>
      <button
        aria-label={`${isFavorite ? 'Remove' : 'Add'} ${canteen.name} ${isFavorite ? 'from' : 'to'} favorites`}
        aria-pressed={isFavorite}
        className={`favorite-toggle${isFavorite ? ' is-favorite' : ''}`}
        onClick={onToggleFavorite}
        type="button"
      >
        <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
      </button>
    </div>
  )
}

function App() {
  const [selectedCanteenId, setSelectedCanteenId] = useState('1')
  const [selectedDate, setSelectedDate] = useState(getLocalDate)
  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarView, setSidebarView] = useState('canteen')
  const [canteenPickerOpen, setCanteenPickerOpen] = useState(false)
  const [favoriteCanteenIds, setFavoriteCanteenIds] = useState(() => {
    const savedFavorites = window.localStorage.getItem(FAVORITE_CANTEENS_STORAGE_KEY)
    return [...new Set(
      (savedFavorites ?? '')
        .split(',')
        .filter((id) => /^\d+$/.test(id)),
    )]
  })
  const [priceCategory, setPriceCategory] = useState(() => {
    const savedCategory = window.localStorage.getItem('mensa-price-category')
    return priceCategoryOptions.some((option) => option.value === savedCategory)
      ? savedCategory
      : 'Studierende'
  })
  const [themePreference, setThemePreference] = useState(() => {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
    return themeOptions.some((option) => option.value === savedTheme)
      ? savedTheme
      : 'system'
  })
  const [systemPrefersDark, setSystemPrefersDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  )
  const menuButtonRef = useRef(null)
  const drawerRef = useRef(null)
  const canteenPickerRef = useRef(null)
  const canteenPickerButtonRef = useRef(null)

  const canteens = useQuery({
    queryKey: ['canteens'],
    queryFn: ({ signal }) => fetchList(`${API_BASE_URL}/canteens`, signal),
    staleTime: 12 * 60 * 60 * 1000,
  })

  const canteen = canteens.data?.find(
    (item) => String(item.id) === selectedCanteenId,
  ) ?? canteens.data?.[0]
  const canteenId = canteen?.id
  const favoriteCanteenIdSet = new Set(favoriteCanteenIds)
  const favoriteCanteens = canteens.data?.filter(
    (item) => favoriteCanteenIdSet.has(String(item.id)),
  ) ?? []
  const otherCanteens = canteens.data?.filter(
    (item) => !favoriteCanteenIdSet.has(String(item.id)),
  ) ?? []
  const orderedCanteens = [...favoriteCanteens, ...otherCanteens]

  const days = useQuery({
    queryKey: ['days', canteenId],
    queryFn: ({ signal }) =>
      fetchList(`${API_BASE_URL}/canteens/${canteenId}/days`, signal),
    enabled: canteenId != null,
    staleTime: 30 * 60 * 1000,
  })

  const validSelectedDate = days.data?.some((day) => day.date === selectedDate)
  const defaultDate = days.data?.find(
    (day) => day.date >= getLocalDate() && !day.closed,
  )?.date ?? days.data?.[0]?.date
  const activeDate = validSelectedDate ? selectedDate : defaultDate

  const meals = useQuery({
    queryKey: ['meals', canteenId, activeDate],
    queryFn: ({ signal }) =>
      fetchList(
        `${API_BASE_URL}/canteens/${canteenId}/days/${activeDate}/meals`,
        signal,
      ),
    enabled: canteenId != null && activeDate != null,
    staleTime: 10 * 60 * 1000,
  })

  const resolvedTheme = themePreference === 'system'
    ? (systemPrefersDark ? 'dark' : 'light')
    : themePreference

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', resolvedTheme === 'dark' ? '#131814' : '#f0f3f0')
  }, [resolvedTheme])

  useEffect(() => {
    window.localStorage.setItem(THEME_STORAGE_KEY, themePreference)
  }, [themePreference])

  useEffect(() => {
    window.localStorage.setItem('mensa-price-category', priceCategory)
  }, [priceCategory])

  useEffect(() => {
    window.localStorage.setItem(
      FAVORITE_CANTEENS_STORAGE_KEY,
      favoriteCanteenIds.join(','),
    )
  }, [favoriteCanteenIds])

  useEffect(() => {
    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)')
    const updateSystemTheme = (event) => setSystemPrefersDark(event.matches)

    colorScheme.addEventListener('change', updateSystemTheme)
    return () => colorScheme.removeEventListener('change', updateSystemTheme)
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined

    const menuButton = menuButtonRef.current
    drawerRef.current?.querySelector('button, select, input')?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      } else if (event.key === 'Tab') {
        const controls = drawerRef.current?.querySelectorAll(
          'button:not([disabled]), select:not([disabled]), input:not([disabled])',
        )
        if (!controls?.length) return

        const firstControl = controls[0]
        const lastControl = controls[controls.length - 1]
        if (event.shiftKey && document.activeElement === firstControl) {
          event.preventDefault()
          lastControl.focus()
        } else if (!event.shiftKey && document.activeElement === lastControl) {
          event.preventDefault()
          firstControl.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      menuButton?.focus()
    }
  }, [menuOpen])

  useEffect(() => {
    if (!canteenPickerOpen) return undefined

    const handlePointerDown = (event) => {
      if (!canteenPickerRef.current?.contains(event.target)) {
        setCanteenPickerOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setCanteenPickerOpen(false)
        canteenPickerButtonRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [canteenPickerOpen])

  const toggleFavoriteCanteen = (canteenIdToToggle) => {
    const id = String(canteenIdToToggle)
    setFavoriteCanteenIds((current) => (
      current.includes(id)
        ? current.filter((favoriteId) => favoriteId !== id)
        : [...current, id]
    ))
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <button
          aria-controls="canteen-sidebar"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          className="menu-toggle"
          onClick={() => setMenuOpen((open) => !open)}
          ref={menuButtonRef}
          type="button"
        >
          <span aria-hidden="true" className={`menu-icon${menuOpen ? ' is-open' : ''}`}>
            <span />
            <span />
            <span />
          </span>
        </button>
        <div className="header-canteen-picker" ref={canteenPickerRef}>
          <button
            aria-controls="canteen-options"
            aria-expanded={canteenPickerOpen}
            aria-label={`Choose a canteen${canteen ? `, currently ${canteen.name}` : ''}`}
            className="canteen-picker-trigger"
            disabled={!canteens.data?.length}
            onClick={() => setCanteenPickerOpen((open) => !open)}
            ref={canteenPickerButtonRef}
            type="button"
          >
            <span className="canteen-picker-copy">
              <span className="canteen-picker-name">
                {canteen?.name ?? (canteens.isError ? 'Canteens unavailable' : 'Loading canteens…')}
              </span>
              {canteen?.city && (
                <span className="canteen-picker-city">{canteen.city}</span>
              )}
            </span>
            <span
              aria-hidden="true"
              className={`select-chevron${canteenPickerOpen ? ' is-open' : ''}`}
            >
              ⌄
            </span>
          </button>
          <div
            aria-label="Choose a canteen"
            className="canteen-options"
            hidden={!canteenPickerOpen}
            id="canteen-options"
            role="group"
          >
            {orderedCanteens.map((item, index) => {
              const isFavorite = favoriteCanteenIdSet.has(String(item.id))

              return (
                <div
                  className={`canteen-option-entry${favoriteCanteens.length > 0 && index === favoriteCanteens.length ? ' is-other-group' : ''}`}
                  key={item.id}
                >
                  {index === 0 && isFavorite && (
                    <p className="canteen-group-label">FAVORITES</p>
                  )}
                  {index === favoriteCanteens.length && index > 0 && (
                    <p className="canteen-group-label">OTHER CANTEENS</p>
                  )}
                  <CanteenOption
                    canteen={item}
                    isFavorite={isFavorite}
                    isSelected={item.id === canteenId}
                    onSelect={() => {
                      setSelectedCanteenId(String(item.id))
                      setCanteenPickerOpen(false)
                      canteenPickerButtonRef.current?.focus()
                    }}
                    onToggleFavorite={() => toggleFavoriteCanteen(item.id)}
                  />
                </div>
              )
            })}
          </div>
        </div>
      </header>

      {menuOpen && (
        <>
          <button
            aria-label="Close menu"
            className="drawer-backdrop"
            onClick={() => setMenuOpen(false)}
            type="button"
          />
          <aside
            aria-labelledby="drawer-heading"
            aria-modal="true"
            className="side-drawer"
            id="canteen-sidebar"
            ref={drawerRef}
            role="dialog"
          >
            <div className="drawer-heading-row">
              <h2 id="drawer-heading">Menu</h2>
              <button
                aria-label="Close menu"
                className="drawer-close"
                onClick={() => setMenuOpen(false)}
                type="button"
              >
                ×
              </button>
            </div>
            <nav aria-label="Menu sections" className="drawer-nav">
              <button
                aria-current={sidebarView === 'canteen' ? 'page' : undefined}
                className={sidebarView === 'canteen' ? 'is-selected' : ''}
                onClick={() => setSidebarView('canteen')}
                type="button"
              >
                Canteen
              </button>
              <button
                aria-current={sidebarView === 'settings' ? 'page' : undefined}
                className={sidebarView === 'settings' ? 'is-selected' : ''}
                onClick={() => setSidebarView('settings')}
                type="button"
              >
                Settings
              </button>
            </nav>
            <div className="drawer-content">
              {sidebarView === 'canteen' ? (
                <section aria-label="Current canteen" className="canteen-panel">
                  <p className="eyebrow">CURRENT CANTEEN</p>
                  {canteens.isPending && (
                    <p className="section-hint">Loading canteens…</p>
                  )}
                  {canteens.isError && (
                    <QueryMessage onRetry={() => canteens.refetch()}>
                      Could not load canteens. Check your connection and try again.
                    </QueryMessage>
                  )}
                  {canteen && (
                    <>
                      <h3>{canteen.name}</h3>
                      <p className="canteen-location">{canteen.city}</p>
                      {canteen.address && (
                        <p className="canteen-address">{canteen.address}</p>
                      )}
                      <p className="canteen-hint">
                        Change canteens using the selector at the top of the page.
                      </p>
                    </>
                  )}
                </section>
              ) : (
                <section aria-label="Settings" className="settings-panel">
                  <h3>Appearance</h3>
                  <p className="settings-description">
                    Choose how Mensa looks on this device.
                  </p>
                  <fieldset className="theme-options">
                    <legend>Theme</legend>
                    {themeOptions.map((option) => (
                      <label
                        className={`theme-option${themePreference === option.value ? ' is-selected' : ''}`}
                        key={option.value}
                      >
                        <input
                          checked={themePreference === option.value}
                          name="theme"
                          onChange={() => setThemePreference(option.value)}
                          type="radio"
                          value={option.value}
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </fieldset>
                  <fieldset className="theme-options price-category-options">
                    <legend>Price category</legend>
                    <p className="settings-description">
                      Show meal prices for:
                    </p>
                    {priceCategoryOptions.map((option) => (
                      <label
                        className={`theme-option${priceCategory === option.value ? ' is-selected' : ''}`}
                        key={option.value}
                      >
                        <input
                          checked={priceCategory === option.value}
                          name="price-category"
                          onChange={() => setPriceCategory(option.value)}
                          type="radio"
                          value={option.value}
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </fieldset>
                </section>
              )}
            </div>
          </aside>
        </>
      )}

      {canteens.isError && !menuOpen && (
        <div className="canteen-error">
          <QueryMessage onRetry={() => canteens.refetch()}>
            Could not load canteens. Check your connection and try again.
          </QueryMessage>
        </div>
      )}

      <section className="date-section" aria-label="Menu dates">
        {days.isPending && canteenId != null && (
          <p className="section-hint">Loading available dates…</p>
        )}
        {days.isError && (
          <QueryMessage onRetry={() => days.refetch()}>
            Could not load menu dates.
          </QueryMessage>
        )}
        {days.data?.length > 0 && (
          <DateBar
            dates={days.data}
            onSelect={setSelectedDate}
            selectedDate={activeDate}
          />
        )}
        {days.isSuccess && days.data.length === 0 && (
          <p className="section-hint">No menu dates are available.</p>
        )}
      </section>

      <section className="menu-section" aria-label="Meals">
        {canteens.isPending && <QueryMessage busy>Loading canteens…</QueryMessage>}
        {meals.isPending && activeDate != null && (
          <QueryMessage busy>Loading meals…</QueryMessage>
        )}
        {meals.isError && (
          <QueryMessage onRetry={() => meals.refetch()}>
            Could not load meals for this date.
          </QueryMessage>
        )}
        {meals.isSuccess && meals.data.length === 0 && (
          <QueryMessage>
            {days.data?.find((day) => day.date === activeDate)?.closed
              ? 'This canteen is closed on this day.'
              : 'No meals are listed for this date.'}
          </QueryMessage>
        )}
        {meals.data?.length > 0 && (
          <div className="meal-list">
            {meals.data.map((meal) => (
              <MealCard key={meal.id} meal={meal} priceCategory={priceCategory} />
            ))}
          </div>
        )}
      </section>

      <footer className="app-footer">
        Menu data from Studentenwerk Dresden
      </footer>
    </main>
  )
}

export default App
